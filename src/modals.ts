import { App, Modal, Notice, setIcon } from "obsidian";
import { t } from "./i18n";
import {
	importCoverFromUrl,
	resolveImageSrc,
	saveImageBlobToVault,
} from "./metadata";
import type { LinkGroup, LinkItem, TidyLinksSettings } from "./types";
import { canonicalCompareKey, isSafeHttpUrl, normalizeUrl } from "./url";

export interface LinkModalResult {
	url: string;
	title: string;
	note: string;
	groupId: string;
	noImage: boolean;
	pinned: boolean;
	coverChanged: boolean;
	customCover?: string;
}

export interface LinkModalOptions {
	groups: LinkGroup[];
	existingLinks: LinkItem[];
	defaultGroupId: string;
	settings: TidyLinksSettings;
	initial?: LinkItem;
	focusCover?: boolean;
	onSubmit: (result: LinkModalResult) => void;
}

export class LinkModal extends Modal {
	private readonly options: LinkModalOptions;

	constructor(app: App, options: LinkModalOptions) {
		super(app);
		this.options = options;
	}

	onOpen(): void {
		const strings = t();
		const { contentEl } = this;
		const initial = this.options.initial;
		const isEdit = Boolean(initial);

		contentEl.empty();
		this.modalEl.addClass("tidylinks-modal");
		this.setTitle(isEdit ? strings.modalEditTitle : strings.modalAddTitle);

		const form = contentEl.createEl("form", { cls: "tidylinks-form" });

		// URL field
		const urlField = form.createDiv({ cls: "tidylinks-field" });
		const urlLabel = urlField.createEl("label", { cls: "tidylinks-label", text: strings.labelUrl });
		const urlInput = urlField.createEl("input", {
			cls: "tidylinks-input",
			type: "text",
			placeholder: "https://…",
			value: initial?.url ?? "",
		});
		urlInput.id = "tidylinks-url-input";
		urlInput.required = true;
		urlLabel.htmlFor = urlInput.id;

		const dupWarning = urlField.createDiv({ cls: "tidylinks-dup-warning tidylinks-hidden" });

		const checkDuplicate = (): void => {
			const { url, valid } = normalizeUrl(urlInput.value, this.options.settings.stripTracking);
			if (!valid) {
				dupWarning.addClass("tidylinks-hidden");
				return;
			}
			const key = canonicalCompareKey(url);
			const match = this.options.existingLinks.find(
				(item) => item.id !== initial?.id && canonicalCompareKey(item.url) === key
			);
			if (match) {
				dupWarning.setText(strings.dupWarning(match.title));
				dupWarning.removeClass("tidylinks-hidden");
			} else {
				dupWarning.addClass("tidylinks-hidden");
			}
		};
		urlInput.addEventListener("input", checkDuplicate);

		// Title field
		const titleField = form.createDiv({ cls: "tidylinks-field" });
		const titleLabel = titleField.createEl("label", { cls: "tidylinks-label" });
		titleLabel.appendText(strings.labelTitle);
		if (!isEdit) {
			titleLabel.createSpan({ cls: "tidylinks-label-hint", text: ` ${strings.labelTitleOptional}` });
		}
		const titleInput = titleField.createEl("input", {
			cls: "tidylinks-input",
			type: "text",
			placeholder: strings.placeholderTitle,
			value: initial?.title ?? "",
		});
		titleInput.id = "tidylinks-title-input";
		titleLabel.htmlFor = titleInput.id;

		// Short note field
		const noteField = form.createDiv({ cls: "tidylinks-field" });
		const noteLabel = noteField.createEl("label", { cls: "tidylinks-label" });
		noteLabel.appendText(strings.labelNote);
		noteLabel.createSpan({ cls: "tidylinks-label-hint", text: ` ${strings.labelNoteOptional}` });
		const noteInput = noteField.createEl("textarea", {
			cls: "tidylinks-textarea",
			placeholder: strings.placeholderNote,
		});
		noteInput.id = "tidylinks-note-input";
		noteInput.rows = 2;
		noteInput.value = initial?.note ?? "";
		noteLabel.htmlFor = noteInput.id;

		// Custom preview image section
		let selectedCover: string | undefined = initial?.noImage ? undefined : initial?.cover;
		let coverChanged = false;
		let coverBusy = false;

		const coverField = form.createDiv({ cls: "tidylinks-field tidylinks-cover-field" });
		coverField.createSpan({ cls: "tidylinks-label", text: strings.labelCoverImage });

		const coverPicker = coverField.createDiv({ cls: "tidylinks-cover-picker" });
		const coverThumb = coverPicker.createDiv({ cls: "tidylinks-cover-thumb" });

		const coverControls = coverPicker.createDiv({ cls: "tidylinks-cover-controls" });
		const coverBtns = coverControls.createDiv({ cls: "tidylinks-cover-btns" });

		const fileInput = coverControls.createEl("input", {
			cls: "tidylinks-hidden",
			type: "file",
		});
		fileInput.accept = "image/jpeg,image/png,image/webp,image/gif,image/avif";

		const chooseFileBtn = coverBtns.createEl("button", {
			cls: "tidylinks-btn tidylinks-btn-secondary tidylinks-btn-sm",
			type: "button",
		});
		setIcon(chooseFileBtn.createSpan({ cls: "tidylinks-btn-icon" }), "image-plus");
		chooseFileBtn.createSpan({ text: strings.coverChooseFile });

		const pasteImgBtn = coverBtns.createEl("button", {
			cls: "tidylinks-btn tidylinks-btn-secondary tidylinks-btn-sm",
			type: "button",
		});
		setIcon(pasteImgBtn.createSpan({ cls: "tidylinks-btn-icon" }), "clipboard-paste");
		pasteImgBtn.createSpan({ text: strings.coverPaste });

		const removeCoverBtn = coverBtns.createEl("button", {
			cls: "tidylinks-btn tidylinks-btn-secondary tidylinks-btn-sm tidylinks-btn-danger-text",
			type: "button",
			text: strings.coverRemove,
		});

		const coverUrlRow = coverControls.createDiv({ cls: "tidylinks-cover-url-row" });
		const coverUrlInput = coverUrlRow.createEl("input", {
			cls: "tidylinks-input tidylinks-input-sm",
			type: "text",
			placeholder: strings.coverUrlPlaceholder,
			value: selectedCover && isSafeHttpUrl(selectedCover) ? selectedCover : "",
		});
		const coverApplyBtn = coverUrlRow.createEl("button", {
			cls: "tidylinks-btn tidylinks-btn-secondary tidylinks-btn-sm",
			type: "button",
			text: strings.coverApplyUrl,
		});

		const coverStatusEl = coverField.createEl("p", {
			cls: "tidylinks-cover-hint",
			text: strings.coverNoneHint,
		});

		// Group + toggles row
		const row = form.createDiv({ cls: "tidylinks-form-row" });

		const groupField = row.createDiv({ cls: "tidylinks-field" });
		const groupLabel = groupField.createEl("label", { cls: "tidylinks-label", text: strings.labelGroup });
		const groupSelect = groupField.createEl("select", { cls: "tidylinks-select dropdown" });
		groupSelect.id = "tidylinks-group-select";
		groupLabel.htmlFor = groupSelect.id;

		const targetGroup = initial?.groupId ?? this.options.defaultGroupId;
		for (const group of this.options.groups) {
			const opt = groupSelect.createEl("option", { text: group.name, value: group.id });
			if (group.id === targetGroup) opt.selected = true;
		}

		const checksCol = row.createDiv({ cls: "tidylinks-checks" });

		const noImgLabel = checksCol.createEl("label", { cls: "tidylinks-check-label" });
		const noImgCheck = noImgLabel.createEl("input", { type: "checkbox" });
		noImgCheck.checked = Boolean(initial?.noImage);
		noImgLabel.createSpan({ text: strings.labelNoImage });

		const pinLabel = checksCol.createEl("label", { cls: "tidylinks-check-label" });
		const pinCheck = pinLabel.createEl("input", { type: "checkbox" });
		pinCheck.checked = Boolean(initial?.pinned);
		pinLabel.createSpan({ text: strings.labelPinned });

		// Footer buttons
		const footer = form.createDiv({ cls: "tidylinks-modal-footer" });
		const cancelBtn = footer.createEl("button", {
			cls: "tidylinks-btn tidylinks-btn-secondary",
			type: "button",
			text: strings.btnCancel,
		});
		cancelBtn.addEventListener("click", () => this.close());

		const submitBtn = footer.createEl("button", {
			cls: "tidylinks-btn tidylinks-btn-primary mod-cta",
			type: "submit",
			text: isEdit ? strings.btnSave : strings.btnAdd,
		});

		const syncCoverUi = (): void => {
			coverThumb.empty();
			const src = !noImgCheck.checked ? resolveImageSrc(this.app, selectedCover) : undefined;
			if (src) {
				const img = coverThumb.createEl("img", { cls: "tidylinks-cover-thumb-img" });
				img.src = src;
				img.alt = "";
				img.addEventListener("error", () => {
					coverThumb.empty();
					setIcon(coverThumb.createSpan({ cls: "tidylinks-cover-thumb-icon" }), "image");
				});
			} else {
				setIcon(coverThumb.createSpan({ cls: "tidylinks-cover-thumb-icon" }), "image");
			}
			removeCoverBtn.toggleClass("tidylinks-hidden", !selectedCover);
			coverPicker.toggleClass("is-muted", noImgCheck.checked);
			chooseFileBtn.disabled = coverBusy;
			pasteImgBtn.disabled = coverBusy;
			coverApplyBtn.disabled = coverBusy;
			removeCoverBtn.disabled = coverBusy;
			submitBtn.disabled = coverBusy;
			coverStatusEl.setText(coverBusy ? strings.coverLoading : strings.coverNoneHint);
		};

		const applyImageBlob = async (blob: Blob, filename?: string): Promise<boolean> => {
			if (coverBusy) return false;
			coverBusy = true;
			syncCoverUi();
			try {
				const buffer = await blob.arrayBuffer();
				const saved = await saveImageBlobToVault(
					this.app,
					buffer,
					blob.type || "",
					this.options.settings.assetFolder,
					filename
				);
				if (saved.error === "too-large") {
					new Notice(strings.coverTooLarge);
					return false;
				}
				if (saved.error || !saved.path) {
					new Notice(strings.coverInvalidImage);
					return false;
				}
				selectedCover = saved.path;
				coverChanged = true;
				noImgCheck.checked = false;
				coverUrlInput.value = "";
				return true;
			} finally {
				coverBusy = false;
				syncCoverUi();
			}
		};

		const applyImageUrl = async (): Promise<boolean> => {
			const raw = coverUrlInput.value.trim();
			if (!raw) return false;
			const { url, valid } = normalizeUrl(raw, false);
			if (!valid || !isSafeHttpUrl(url)) {
				new Notice(strings.coverUrlInvalid);
				return false;
			}
			if (coverBusy) return false;
			coverBusy = true;
			syncCoverUi();
			try {
				const imported = await importCoverFromUrl(this.app, url, this.options.settings);
				if (!imported) {
					new Notice(strings.coverUrlFailed);
					return false;
				}
				selectedCover = imported;
				coverChanged = true;
				noImgCheck.checked = false;
				if (!isSafeHttpUrl(imported)) {
					coverUrlInput.value = "";
				}
				return true;
			} finally {
				coverBusy = false;
				syncCoverUi();
			}
		};

		chooseFileBtn.addEventListener("click", () => {
			fileInput.value = "";
			fileInput.click();
		});

		fileInput.addEventListener("change", () => {
			const file = fileInput.files?.[0];
			if (!file) return;
			void applyImageBlob(file, file.name);
		});

		const handlePasteImageClick = async (): Promise<void> => {
			try {
				if (typeof navigator === "undefined" || !navigator.clipboard || typeof navigator.clipboard.read !== "function") {
					new Notice(strings.coverClipboardUnsupported);
					return;
				}
				const items = await navigator.clipboard.read();
				for (const item of items) {
					const imageType = item.types.find((type) => type.startsWith("image/") && type !== "image/svg+xml");
					if (imageType) {
						const blob = await item.getType(imageType);
						await applyImageBlob(blob);
						return;
					}
				}
				new Notice(strings.coverClipboardEmpty);
			} catch {
				new Notice(strings.coverClipboardUnsupported);
			}
		};

		pasteImgBtn.addEventListener("click", () => {
			void handlePasteImageClick();
		});

		removeCoverBtn.addEventListener("click", () => {
			selectedCover = undefined;
			coverChanged = true;
			coverUrlInput.value = "";
			syncCoverUi();
		});

		coverApplyBtn.addEventListener("click", () => {
			void applyImageUrl();
		});

		coverUrlInput.addEventListener("keydown", (e) => {
			if (e.key === "Enter") {
				e.preventDefault();
				void applyImageUrl();
			}
		});

		noImgCheck.addEventListener("change", syncCoverUi);

		// Allow pasting an image directly anywhere inside the modal
		form.addEventListener("paste", (e: ClipboardEvent) => {
			const items = e.clipboardData?.items;
			if (!items) return;
			for (let i = 0; i < items.length; i += 1) {
				const item = items[i];
				if (item.kind === "file" && item.type.startsWith("image/")) {
					const file = item.getAsFile();
					if (file) {
						e.preventDefault();
						void applyImageBlob(file, file.name);
						return;
					}
				}
			}
		});

		syncCoverUi();

		const handleSubmit = async (): Promise<void> => {
			if (coverBusy) return;
			const { valid } = normalizeUrl(urlInput.value, this.options.settings.stripTracking);
			if (!valid) {
				new Notice(strings.noticeInvalidUrl);
				urlInput.focus();
				return;
			}

			// If user typed a new image URL without clicking Apply first, import it automatically
			const pendingUrl = coverUrlInput.value.trim();
			if (pendingUrl && !noImgCheck.checked && pendingUrl !== selectedCover) {
				const ok = await applyImageUrl();
				if (!ok) return;
			}

			this.close();
			this.options.onSubmit({
				url: urlInput.value,
				title: titleInput.value.trim(),
				note: noteInput.value.trim(),
				groupId: groupSelect.value,
				noImage: noImgCheck.checked,
				pinned: pinCheck.checked,
				coverChanged,
				customCover: noImgCheck.checked ? undefined : selectedCover,
			});
		};

		form.addEventListener("submit", (e) => {
			e.preventDefault();
			void handleSubmit();
		});

		// Focus appropriate field cleanly
		window.setTimeout(() => {
			if (this.options.focusCover) {
				coverUrlInput.focus();
			} else {
				urlInput.focus();
				if (isEdit) urlInput.select();
			}
		}, 10);
	}

	onClose(): void {
		this.contentEl.empty();
	}
}

export class GroupModal extends Modal {
	private readonly initialName: string;
	private readonly onSubmit: (name: string) => void;

	constructor(app: App, initialName: string, onSubmit: (name: string) => void) {
		super(app);
		this.initialName = initialName;
		this.onSubmit = onSubmit;
	}

	onOpen(): void {
		const strings = t();
		const { contentEl } = this;
		const isRename = this.initialName.length > 0;

		contentEl.empty();
		this.modalEl.addClass("tidylinks-modal", "tidylinks-modal-sm");
		this.setTitle(isRename ? strings.modalRenameGroupTitle : strings.modalNewGroupTitle);

		const form = contentEl.createEl("form", { cls: "tidylinks-form" });
		const input = form.createEl("input", {
			cls: "tidylinks-input",
			type: "text",
			placeholder: strings.placeholderGroupName,
			value: this.initialName,
		});
		input.required = true;

		const footer = form.createDiv({ cls: "tidylinks-modal-footer" });
		const cancelBtn = footer.createEl("button", {
			cls: "tidylinks-btn tidylinks-btn-secondary",
			type: "button",
			text: strings.btnCancel,
		});
		cancelBtn.addEventListener("click", () => this.close());

		footer.createEl("button", {
			cls: "tidylinks-btn tidylinks-btn-primary mod-cta",
			type: "submit",
			text: isRename ? strings.btnSave : strings.btnCreate,
		});

		form.addEventListener("submit", (e) => {
			e.preventDefault();
			const name = input.value.trim();
			if (!name) return;
			this.close();
			this.onSubmit(name);
		});

		window.setTimeout(() => {
			input.focus();
			if (isRename) input.select();
		}, 10);
	}

	onClose(): void {
		this.contentEl.empty();
	}
}

export class ConfirmModal extends Modal {
	private readonly titleText: string;
	private readonly bodyText: string;
	private readonly confirmLabel: string;
	private readonly onConfirm: () => void;

	constructor(app: App, titleText: string, bodyText: string, confirmLabel: string, onConfirm: () => void) {
		super(app);
		this.titleText = titleText;
		this.bodyText = bodyText;
		this.confirmLabel = confirmLabel;
		this.onConfirm = onConfirm;
	}

	onOpen(): void {
		const strings = t();
		const { contentEl } = this;
		contentEl.empty();
		this.modalEl.addClass("tidylinks-modal", "tidylinks-modal-sm");
		this.setTitle(this.titleText);

		contentEl.createEl("p", { cls: "tidylinks-confirm-body", text: this.bodyText });

		const footer = contentEl.createDiv({ cls: "tidylinks-modal-footer" });
		const cancelBtn = footer.createEl("button", {
			cls: "tidylinks-btn tidylinks-btn-secondary",
			type: "button",
			text: strings.btnCancel,
		});
		cancelBtn.addEventListener("click", () => this.close());

		const confirmBtn = footer.createEl("button", {
			cls: "tidylinks-btn mod-warning",
			type: "button",
			text: this.confirmLabel,
		});
		confirmBtn.addEventListener("click", () => {
			this.close();
			this.onConfirm();
		});
	}

	onClose(): void {
		this.contentEl.empty();
	}
}

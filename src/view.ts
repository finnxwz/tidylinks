import { Menu, Notice, Platform, TextFileView, normalizePath, setIcon, type WorkspaceLeaf } from "obsidian";
import { t } from "./i18n";
import type TidyLinksPlugin from "./main";
import { fetchLinkMetadata, resolveImageSrc } from "./metadata";
import { ConfirmModal, GroupModal, LinkModal, type LinkModalResult } from "./modals";
import { createId, parseBoard, serializeBoard } from "./parser";
import { VIEW_TYPE_TIDYLINKS, type BoardData, type BoardViewMode, type LinkItem } from "./types";
import {
	canonicalCompareKey,
	colorFromDomain,
	extractUrlsFromText,
	getDefaultTitle,
	getDomain,
	getGlyph,
	isSafeHttpUrl,
	normalizeUrl,
} from "./url";

const MAX_PASTE_BATCH = 20;
const BULK_PREVIEW_CONCURRENCY = 3;
const TOUCH_HOLD_MS = 380;
const TOUCH_MOVE_CANCEL_PX = 10;
const ILLEGAL_FILENAME_RE = /[\\/:*?"<>|]/;

interface AddLinkInput {
	rawUrl: string;
	customTitle?: string;
	note?: string;
	groupId: string;
	noImage?: boolean;
	pinned?: boolean;
	customCover?: string;
	silent?: boolean;
}

type TouchDropTarget =
	| { kind: "item"; id: string; el: HTMLElement }
	| { kind: "section"; groupId: string; el: HTMLElement };

interface ActiveTouchDrag {
	id: string;
	touchId: number;
	sourceEl: HTMLElement;
	ghostEl: HTMLElement;
	offsetX: number;
	offsetY: number;
	dropTarget: TouchDropTarget | null;
}

export class TidyLinksView extends TextFileView {
	private readonly plugin: TidyLinksPlugin;
	private board: BoardData;
	private filter = "all";
	private search = "";
	private collapsed = new Set<string>();
	private dragId: string | null = null;
	private touchDrag: ActiveTouchDrag | null = null;
	private cancelTouchHold: (() => void) | null = null;
	private suppressClickUntil = 0;
	private bulkFetching = false;
	private lastSerialized = "";
	private pendingKeys = new Map<string, number>();

	// Persistent DOM references (so search & title inputs keep focus during re-renders)
	private titleInputEl!: HTMLInputElement;
	private metaEl!: HTMLParagraphElement;
	private addBtnLabelEl!: HTMLSpanElement;
	private moreBtnEl!: HTMLButtonElement;
	private toolbarEl!: HTMLDivElement;
	private searchInputEl!: HTMLInputElement;
	private segmentedEl!: HTMLDivElement;
	private gridBtnEl!: HTMLButtonElement;
	private gridBtnLabelEl!: HTMLSpanElement;
	private listBtnEl!: HTMLButtonElement;
	private listBtnLabelEl!: HTMLSpanElement;
	private filterBarEl!: HTMLDivElement;
	private boardContentEl!: HTMLDivElement;
	private pasteHintEl!: HTMLParagraphElement;

	constructor(leaf: WorkspaceLeaf, plugin: TidyLinksPlugin) {
		super(leaf);
		this.plugin = plugin;
		this.board = {
			frontmatterLines: [],
			view: plugin.settings.defaultView,
			groups: [{ id: createId("g"), name: t().defaultGroup }],
			links: [],
			extraMarkdown: "",
		};
	}

	getViewType(): string {
		return VIEW_TYPE_TIDYLINKS;
	}

	getDisplayText(): string {
		return this.file?.basename ?? "TidyLinks";
	}

	getIcon(): string {
		return "bookmark";
	}

	getViewData(): string {
		const serialized = serializeBoard(this.board);
		this.lastSerialized = serialized;
		return serialized;
	}

	setViewData(data: string, clear: boolean): void {
		if (clear) {
			this.filter = "all";
			this.search = "";
			this.collapsed.clear();
			this.pendingKeys.clear();
			if (this.searchInputEl) this.searchInputEl.value = "";
		}

		if (!clear && data === this.lastSerialized) {
			this.syncTitle();
			return;
		}

		this.lastSerialized = data;
		this.board = parseBoard(data, this.plugin.settings.defaultView, t().defaultGroup);

		// Re-apply active loading indicator if a metadata fetch is still running
		if (this.pendingKeys.size > 0) {
			for (const item of this.board.links) {
				if ((this.pendingKeys.get(canonicalCompareKey(item.url)) ?? 0) > 0) {
					item.loading = true;
				}
			}
		}

		// Keep filter valid if a group disappeared externally
		if (
			this.filter !== "all" &&
			this.filter !== "pinned" &&
			!this.board.groups.some((g) => g.id === this.filter)
		) {
			this.filter = "all";
		}

		this.render();
	}

	clear(): void {
		this.lastSerialized = "";
		this.pendingKeys.clear();
		this.board = {
			frontmatterLines: [],
			view: this.plugin.settings.defaultView,
			groups: [{ id: createId("g"), name: t().defaultGroup }],
			links: [],
			extraMarkdown: "",
		};
	}

	async onOpen(): Promise<void> {
		const strings = t();
		this.contentEl.empty();
		this.contentEl.addClass("tidylinks-root");

		this.addAction("file-text", strings.openAsMarkdown, () => {
			if (this.file) {
				void this.plugin.openLeafAsMarkdown(this.leaf, this.file);
			}
		});

		const inner = this.contentEl.createDiv({ cls: "tidylinks-container" });

		// Header
		const header = inner.createDiv({ cls: "tidylinks-header" });
		const titleWrap = header.createDiv({ cls: "tidylinks-title-wrap" });

		this.titleInputEl = titleWrap.createEl("input", {
			cls: "tidylinks-title-input",
			type: "text",
			value: this.file?.basename ?? "",
		});
		this.titleInputEl.spellcheck = false;
		this.titleInputEl.addEventListener("keydown", (e) => {
			if (e.key === "Enter") {
				e.preventDefault();
				this.titleInputEl.blur();
			} else if (e.key === "Escape") {
				this.titleInputEl.value = this.file?.basename ?? "";
				this.titleInputEl.blur();
			}
		});
		this.titleInputEl.addEventListener("blur", () => {
			void this.commitRename();
		});

		this.metaEl = titleWrap.createEl("p", { cls: "tidylinks-meta" });

		const headerActions = header.createDiv({ cls: "tidylinks-header-actions" });

		const addBtn = headerActions.createEl("button", {
			cls: "tidylinks-btn tidylinks-btn-primary tidylinks-add-btn",
			type: "button",
		});
		const addIcon = addBtn.createSpan({ cls: "tidylinks-btn-icon" });
		setIcon(addIcon, "plus");
		this.addBtnLabelEl = addBtn.createSpan({ text: strings.addLink });
		addBtn.addEventListener("click", () => this.openAddModal());

		this.moreBtnEl = headerActions.createEl("button", {
			cls: "tidylinks-icon-btn",
			type: "button",
		});
		this.moreBtnEl.setAttribute("aria-label", strings.moreOptions);
		setIcon(this.moreBtnEl, "more-horizontal");
		this.moreBtnEl.addEventListener("click", (e) => this.openBoardMenu(e));

		// Compact toolbar: search + Cards/List toggle
		this.toolbarEl = inner.createDiv({ cls: "tidylinks-toolbar" });

		const searchWrap = this.toolbarEl.createDiv({ cls: "tidylinks-search-wrap" });
		const searchIcon = searchWrap.createSpan({ cls: "tidylinks-search-icon" });
		setIcon(searchIcon, "search");
		this.searchInputEl = searchWrap.createEl("input", {
			cls: "tidylinks-search-input",
			type: "search",
			placeholder: strings.searchPlaceholder,
		});
		this.searchInputEl.addEventListener("input", () => {
			this.search = this.searchInputEl.value;
			this.renderBoardContent();
		});

		this.segmentedEl = this.toolbarEl.createDiv({ cls: "tidylinks-segmented" });
		this.segmentedEl.setAttribute("role", "group");
		this.segmentedEl.setAttribute("aria-label", strings.viewChooseAria);

		this.gridBtnEl = this.segmentedEl.createEl("button", { cls: "tidylinks-seg-btn", type: "button" });
		this.gridBtnEl.setAttribute("aria-label", strings.viewCards);
		setIcon(this.gridBtnEl.createSpan({ cls: "tidylinks-seg-icon" }), "layout-grid");
		this.gridBtnLabelEl = this.gridBtnEl.createSpan({ cls: "tidylinks-seg-label", text: strings.viewCards });
		this.gridBtnEl.addEventListener("click", () => this.setViewMode("grid"));

		this.listBtnEl = this.segmentedEl.createEl("button", { cls: "tidylinks-seg-btn", type: "button" });
		this.listBtnEl.setAttribute("aria-label", strings.viewList);
		setIcon(this.listBtnEl.createSpan({ cls: "tidylinks-seg-icon" }), "list");
		this.listBtnLabelEl = this.listBtnEl.createSpan({ cls: "tidylinks-seg-label", text: strings.viewList });
		this.listBtnEl.addEventListener("click", () => this.setViewMode("list"));

		// Filter pills
		this.filterBarEl = inner.createDiv({ cls: "tidylinks-filters" });
		this.filterBarEl.setAttribute("role", "tablist");

		// Sections container
		this.boardContentEl = inner.createDiv({ cls: "tidylinks-content" });

		// Subtle hint at the bottom
		this.pasteHintEl = inner.createEl("p", { cls: "tidylinks-paste-hint", text: strings.pasteHint });
		if (Platform.isMobile) {
			this.pasteHintEl.addClass("tidylinks-hidden");
		}

		// Paste URLs anywhere while this board is active
		this.registerDomEvent(document, "paste", (e: ClipboardEvent) => this.handlePaste(e));

		// Keep inline title synced when renamed from the file explorer
		this.registerEvent(
			this.app.vault.on("rename", (file) => {
				if (this.file && file.path === this.file.path) {
					this.syncTitle();
				}
			})
		);

		// Drag & drop URLs from a browser onto the board
		this.registerDomEvent(this.contentEl, "dragover", (e: DragEvent) => {
			if (this.dragId) return;
			const types = e.dataTransfer?.types;
			if (types && (types.includes("text/uri-list") || types.includes("text/plain"))) {
				e.preventDefault();
				if (e.dataTransfer) e.dataTransfer.dropEffect = "copy";
				this.contentEl.addClass("is-external-drop");
			}
		});
		this.registerDomEvent(this.contentEl, "dragleave", (e: DragEvent) => {
			if (!this.contentEl.contains(e.relatedTarget as Node | null)) {
				this.contentEl.removeClass("is-external-drop");
			}
		});
		this.registerDomEvent(this.contentEl, "drop", (e: DragEvent) => {
			this.contentEl.removeClass("is-external-drop");
			if (this.dragId) return;
			const raw = e.dataTransfer?.getData("text/uri-list") || e.dataTransfer?.getData("text/plain") || "";
			const urls = extractUrlsFromText(raw);
			if (urls.length === 0) return;
			e.preventDefault();
			this.addMultipleUrls(urls);
		});

		this.render();
	}

	async onClose(): Promise<void> {
		this.clearTouchDrag();
		this.pendingKeys.clear();
		this.contentEl.empty();
	}

	public refreshLanguage(): void {
		if (!this.boardContentEl) return;
		const strings = t();
		this.addBtnLabelEl?.setText(strings.addLink);
		this.moreBtnEl?.setAttribute("aria-label", strings.moreOptions);
		if (this.searchInputEl) this.searchInputEl.placeholder = strings.searchPlaceholder;
		this.segmentedEl?.setAttribute("aria-label", strings.viewChooseAria);
		this.gridBtnEl?.setAttribute("aria-label", strings.viewCards);
		this.gridBtnLabelEl?.setText(strings.viewCards);
		this.listBtnEl?.setAttribute("aria-label", strings.viewList);
		this.listBtnLabelEl?.setText(strings.viewList);
		this.pasteHintEl?.setText(strings.pasteHint);
		this.render();
	}

	public getReferencedAssetPaths(): string[] {
		const paths: string[] = [];
		for (const link of this.board.links) {
			if (link.cover) paths.push(link.cover);
			if (link.favicon) paths.push(link.favicon);
		}
		return paths;
	}

	public openAddModal(initial?: LinkItem, focusCover = false): void {
		const defaultGroupId = this.getActiveDefaultGroupId();
		new LinkModal(this.app, {
			groups: this.board.groups,
			existingLinks: this.board.links,
			defaultGroupId,
			settings: this.plugin.settings,
			initial,
			focusCover,
			onSubmit: (result) => {
				if (initial) {
					this.updateLink(initial.id, result);
				} else {
					void this.addLink({
						rawUrl: result.url,
						customTitle: result.title,
						note: result.note,
						groupId: result.groupId,
						noImage: result.noImage,
						pinned: result.pinned,
						customCover: result.coverChanged ? result.customCover : undefined,
					});
				}
			},
		}).open();
	}

	private getActiveDefaultGroupId(): string {
		if (this.filter !== "all" && this.filter !== "pinned") {
			const match = this.board.groups.find((g) => g.id === this.filter);
			if (match) return match.id;
		}
		if (this.board.groups.length === 0) {
			this.board.groups.push({ id: createId("g"), name: t().defaultGroup });
		}
		return this.board.groups[0].id;
	}

	private persist(): void {
		this.lastSerialized = serializeBoard(this.board);
		this.requestSave();
	}

	private syncTitle(): void {
		if (!this.titleInputEl || !this.file) return;
		if (document.activeElement !== this.titleInputEl) {
			this.titleInputEl.value = this.file.basename;
		}
	}

	private async commitRename(): Promise<void> {
		if (!this.file) return;
		const strings = t();
		const nextName = this.titleInputEl.value.trim();
		if (nextName === this.file.basename) return;

		if (!nextName) {
			new Notice(strings.noticeTitleEmpty);
			this.titleInputEl.value = this.file.basename;
			return;
		}
		if (ILLEGAL_FILENAME_RE.test(nextName)) {
			new Notice(strings.noticeRenameFailed);
			this.titleInputEl.value = this.file.basename;
			return;
		}

		const parentPath = this.file.parent && !this.file.parent.isRoot() ? this.file.parent.path : "";
		const targetPath = normalizePath(parentPath ? `${parentPath}/${nextName}.md` : `${nextName}.md`);

		try {
			await this.app.fileManager.renameFile(this.file, targetPath);
		} catch {
			new Notice(strings.noticeRenameFailed);
			this.titleInputEl.value = this.file.basename;
		}
	}

	private setViewMode(mode: BoardViewMode): void {
		if (this.board.view === mode) return;
		this.board.view = mode;
		this.persist();
		this.render();
	}

	private openBoardMenu(e: MouseEvent): void {
		const strings = t();
		const menu = new Menu();

		menu.addItem((item) =>
			item
				.setTitle(strings.newGroup)
				.setIcon("folder-plus")
				.onClick(() => this.openNewGroupModal())
		);

		if (this.board.links.length > 0) {
			menu.addItem((item) =>
				item
					.setTitle(strings.loadMissingPreviews)
					.setIcon("refresh-cw")
					.onClick(() => void this.loadMissingPreviews())
			);
		}

		menu.addItem((item) =>
			item
				.setTitle(`${strings.stripTracking}: ${this.plugin.settings.stripTracking ? strings.on : strings.off}`)
				.setIcon("sparkles")
				.onClick(async () => {
					this.plugin.settings.stripTracking = !this.plugin.settings.stripTracking;
					await this.plugin.saveSettings();
					new Notice(this.plugin.settings.stripTracking ? strings.noticeTrackingOn : strings.noticeTrackingOff);
				})
		);

		const groupKeys = this.board.groups.map((g) => `sec-${g.id}`);
		const allCollapsed = groupKeys.length > 0 && groupKeys.every((k) => this.collapsed.has(k));
		menu.addItem((item) =>
			item
				.setTitle(allCollapsed ? strings.expandGroups : strings.collapseGroups)
				.setIcon(allCollapsed ? "unfold-vertical" : "fold-vertical")
				.onClick(() => {
					if (allCollapsed) {
						groupKeys.forEach((k) => this.collapsed.delete(k));
					} else {
						groupKeys.forEach((k) => this.collapsed.add(k));
					}
					this.renderBoardContent();
				})
		);

		menu.addSeparator();

		menu.addItem((item) =>
			item
				.setTitle(strings.openAsMarkdown)
				.setIcon("file-text")
				.onClick(() => {
					if (this.file) void this.plugin.openLeafAsMarkdown(this.leaf, this.file);
				})
		);

		menu.addItem((item) =>
			item
				.setTitle(strings.convertToMarkdown)
				.setIcon("undo-2")
				.onClick(() => {
					if (this.file) void this.plugin.convertBoardToMarkdown(this.file, this.leaf);
				})
		);

		menu.showAtMouseEvent(e);
	}

	private openNewGroupModal(): void {
		new GroupModal(this.app, "", (name) => {
			const group = { id: createId("g"), name };
			this.board.groups.push(group);
			this.persist();
			this.render();
			new Notice(t().noticeGroupCreated(name));
		}).open();
	}

	private openGroupMenu(e: MouseEvent, groupId: string): void {
		const group = this.board.groups.find((g) => g.id === groupId);
		if (!group) return;
		const strings = t();
		const menu = new Menu();

		menu.addItem((item) =>
			item
				.setTitle(strings.renameGroup)
				.setIcon("pencil")
				.onClick(() => {
					new GroupModal(this.app, group.name, (nextName) => {
						group.name = nextName;
						this.persist();
						this.render();
						new Notice(strings.noticeGroupRenamed(nextName));
					}).open();
				})
		);

		menu.addItem((item) =>
			item
				.setTitle(strings.deleteGroup)
				.setIcon("trash-2")
				.onClick(() => {
					if (this.board.groups.length <= 1) {
						new Notice(strings.noticeLastGroupCannotDelete);
						return;
					}
					const fallback = this.board.groups.find((g) => g.id !== groupId);
					if (!fallback) return;
					const count = this.board.links.filter((l) => l.groupId === groupId).length;
					new ConfirmModal(
						this.app,
						strings.confirmDeleteGroupTitle,
						strings.confirmDeleteGroupBody(group.name, count, fallback.name),
						strings.btnDelete,
						() => {
							for (const link of this.board.links) {
								if (link.groupId === groupId) link.groupId = fallback.id;
							}
							this.board.groups = this.board.groups.filter((g) => g.id !== groupId);
							if (this.filter === groupId) this.filter = "all";
							this.collapsed.delete(`sec-${groupId}`);
							this.persist();
							this.render();
							new Notice(strings.noticeGroupDeleted(group.name));
						}
					).open();
				})
		);

		menu.showAtMouseEvent(e);
	}

	private openItemMenu(e: MouseEvent, link: LinkItem): void {
		const strings = t();
		const menu = new Menu();

		menu.addItem((item) =>
			item
				.setTitle(strings.openLink)
				.setIcon("external-link")
				.onClick(() => this.openExternal(link.url))
		);

		menu.addItem((item) =>
			item
				.setTitle(strings.copyUrl)
				.setIcon("copy")
				.onClick(async () => {
					try {
						await navigator.clipboard.writeText(link.url);
						new Notice(strings.noticeCopiedUrl);
					} catch {
						// Clipboard denied
					}
				})
		);

		menu.addSeparator();

		menu.addItem((item) =>
			item
				.setTitle(link.pinned ? strings.unpin : strings.pin)
				.setIcon("pin")
				.onClick(() => this.togglePin(link.id))
		);

		menu.addItem((item) =>
			item
				.setTitle(strings.edit)
				.setIcon("pencil")
				.onClick(() => this.openAddModal(link))
		);

		menu.addItem((item) =>
			item
				.setTitle(strings.setCustomImage)
				.setIcon("image-plus")
				.onClick(() => this.openAddModal(link, true))
		);

		if (this.plugin.settings.fetchPreviews && !link.noImage) {
			menu.addItem((item) =>
				item
					.setTitle(strings.refreshPreview)
					.setIcon("refresh-cw")
					.onClick(() => void this.refreshPreview(link.id))
			);
		}

		// Accessible reordering (especially useful on mobile where HTML5 drag-and-drop does not fire)
		const siblings = this.getSiblingIds(link);
		const pos = siblings.indexOf(link.id);
		if (pos > 0) {
			menu.addItem((item) =>
				item
					.setTitle(strings.moveUp)
					.setIcon("arrow-up")
					.onClick(() => this.moveLinkRelative(link.id, -1))
			);
		}
		if (pos !== -1 && pos < siblings.length - 1) {
			menu.addItem((item) =>
				item
					.setTitle(strings.moveDown)
					.setIcon("arrow-down")
					.onClick(() => this.moveLinkRelative(link.id, 1))
			);
		}

		if (this.board.groups.length > 1) {
			menu.addSeparator();
			for (const group of this.board.groups) {
				if (group.id === link.groupId) continue;
				menu.addItem((item) =>
					item
						.setTitle(`${strings.moveToGroup}: ${group.name}`)
						.setIcon("folder")
						.onClick(() => {
							link.groupId = group.id;
							this.persist();
							this.render();
						})
				);
			}
		}

		menu.addSeparator();

		menu.addItem((item) =>
			item
				.setTitle(strings.remove)
				.setIcon("trash-2")
				.onClick(() => this.removeLink(link.id))
		);

		menu.showAtMouseEvent(e);
	}

	private getSiblingIds(link: LinkItem): string[] {
		if (this.filter === "all" && !this.search.trim()) {
			if (link.pinned) return this.board.links.filter((l) => l.pinned).map((l) => l.id);
			return this.board.links.filter((l) => !l.pinned && l.groupId === link.groupId).map((l) => l.id);
		}
		if (this.filter === "pinned") {
			return this.board.links.filter((l) => l.pinned).map((l) => l.id);
		}
		return this.board.links.filter((l) => l.groupId === link.groupId).map((l) => l.id);
	}

	private moveLinkRelative(id: string, delta: -1 | 1): void {
		const link = this.board.links.find((l) => l.id === id);
		if (!link) return;
		const siblings = this.getSiblingIds(link);
		const pos = siblings.indexOf(id);
		const swapPos = pos + delta;
		if (pos === -1 || swapPos < 0 || swapPos >= siblings.length) return;
		const swapId = siblings[swapPos];

		const aIdx = this.board.links.findIndex((l) => l.id === id);
		const bIdx = this.board.links.findIndex((l) => l.id === swapId);
		if (aIdx === -1 || bIdx === -1) return;

		const tmp = this.board.links[aIdx];
		this.board.links[aIdx] = this.board.links[bIdx];
		this.board.links[bIdx] = tmp;
		this.persist();
		this.renderBoardContent();
	}

	private handlePaste(e: ClipboardEvent): void {
		if (this.app.workspace.getActiveViewOfType(TidyLinksView) !== this) return;
		// Don't hijack pastes while a modal or editable field is active
		if (document.querySelector(".modal-container")) return;
		const active = document.activeElement as HTMLElement | null;
		if (active && (active.tagName === "INPUT" || active.tagName === "TEXTAREA" || active.tagName === "SELECT" || active.isContentEditable)) {
			return;
		}
		const text = e.clipboardData?.getData("text/plain") ?? "";
		const urls = extractUrlsFromText(text);
		if (urls.length === 0) return;

		e.preventDefault();
		this.addMultipleUrls(urls);
	}

	private addMultipleUrls(rawUrls: string[]): void {
		const strings = t();
		const groupId = this.getActiveDefaultGroupId();
		let capped = rawUrls;
		if (rawUrls.length > MAX_PASTE_BATCH) {
			capped = rawUrls.slice(0, MAX_PASTE_BATCH);
			new Notice(strings.noticeTooManyUrls(MAX_PASTE_BATCH));
		}

		const batch = capped.length > 1;
		let added = 0;

		for (const raw of capped) {
			const { url, valid } = normalizeUrl(raw, this.plugin.settings.stripTracking);
			if (!valid) continue;
			const key = canonicalCompareKey(url);
			const dup = this.board.links.find((l) => canonicalCompareKey(l.url) === key);
			if (dup) {
				if (!batch) new Notice(strings.noticeDuplicate(dup.title));
				continue;
			}
			added += 1;
			void this.addLink({ rawUrl: raw, groupId, silent: batch });
		}

		if (batch && added > 0) {
			new Notice(strings.noticeLinksAdded(added));
		}
	}

	private incrementPending(key: string): void {
		this.pendingKeys.set(key, (this.pendingKeys.get(key) ?? 0) + 1);
	}

	private decrementPending(key: string): void {
		const next = (this.pendingKeys.get(key) ?? 0) - 1;
		if (next <= 0) this.pendingKeys.delete(key);
		else this.pendingKeys.set(key, next);
	}

	private async addLink(input: AddLinkInput): Promise<void> {
		const strings = t();
		const { url, stripped, valid } = normalizeUrl(input.rawUrl, this.plugin.settings.stripTracking);
		if (!valid) {
			if (!input.silent) new Notice(strings.noticeInvalidUrl);
			return;
		}

		const domain = getDomain(url);
		const shouldFetch = this.plugin.settings.fetchPreviews;
		const key = canonicalCompareKey(url);

		const item: LinkItem = {
			id: createId("l"),
			url,
			title: input.customTitle?.trim() || getDefaultTitle(url),
			note: input.note?.trim() ?? "",
			groupId: input.groupId,
			pinned: Boolean(input.pinned),
			cover: input.noImage ? undefined : input.customCover,
			color: colorFromDomain(domain),
			noImage: Boolean(input.noImage),
			loading: shouldFetch,
		};

		if (
			(this.filter === "pinned" && !item.pinned) ||
			(this.filter !== "all" && this.filter !== "pinned" && this.filter !== item.groupId)
		) {
			this.filter = "all";
		}
		this.collapsed.delete(`sec-${item.groupId}`);

		if (shouldFetch) this.incrementPending(key);

		this.board.links.unshift(item);
		this.persist();
		this.render();

		if (stripped && !input.silent) {
			new Notice(strings.noticeTrackingStripped);
		}

		if (!shouldFetch) {
			if (!input.silent && !stripped) new Notice(strings.noticeLinkAdded);
			return;
		}

		const hasCustomCover = Boolean(input.customCover && !input.noImage);
		const meta = await fetchLinkMetadata(this.app, url, this.plugin.settings, {
			skipCover: Boolean(input.noImage || hasCustomCover),
		});
		this.decrementPending(key);

		// Re-locate in case setViewData replaced array references while fetching
		const target =
			this.board.links.find((l) => l.id === item.id) ??
			this.board.links.find((l) => canonicalCompareKey(l.url) === key);

		if (!target) return;

		target.loading = false;
		if (!input.customTitle?.trim() && meta.title) {
			target.title = meta.title;
		}
		if (!target.noImage && !hasCustomCover && meta.cover) {
			target.cover = meta.cover;
		}
		if (meta.favicon) {
			target.favicon = meta.favicon;
		}
		if (meta.themeColor) {
			target.color = meta.themeColor;
		}

		this.persist();
		this.render();

		if (!input.silent && !stripped) {
			new Notice(target.cover || target.noImage ? strings.noticeLinkAdded : strings.noticeLinkAddedNoPreview);
		}
	}

	private updateLink(id: string, result: LinkModalResult): void {
		const link = this.board.links.find((l) => l.id === id);
		if (!link) return;
		const { url } = normalizeUrl(result.url, this.plugin.settings.stripTracking);
		const urlChanged = canonicalCompareKey(url) !== canonicalCompareKey(link.url);
		const reEnabledImage = link.noImage && !result.noImage && !link.cover && !result.customCover;

		link.url = url;
		link.title = result.title || getDefaultTitle(url);
		link.note = result.note;
		link.groupId = result.groupId;
		link.pinned = result.pinned;
		link.noImage = result.noImage;

		if (urlChanged) {
			link.color = colorFromDomain(getDomain(url));
			if (!result.coverChanged) {
				link.cover = undefined;
			}
			link.favicon = undefined;
		}

		if (result.noImage) {
			link.cover = undefined;
		} else if (result.coverChanged) {
			link.cover = result.customCover;
		}

		this.persist();
		this.render();
		new Notice(t().noticeSaved);

		const shouldFetchMeta =
			(urlChanged || reEnabledImage) &&
			this.plugin.settings.fetchPreviews &&
			!link.noImage;

		if (shouldFetchMeta) {
			void this.refreshPreview(link.id, true, Boolean(result.coverChanged && result.customCover));
		}
	}

	private async refreshPreview(id: string, silent = false, keepExistingCover = false): Promise<boolean> {
		const link = this.board.links.find((l) => l.id === id);
		if (!link) return false;
		const key = canonicalCompareKey(link.url);
		this.incrementPending(key);
		link.loading = true;
		this.renderBoardContent();

		const skipCover = Boolean(link.noImage || (keepExistingCover && link.cover));
		const meta = await fetchLinkMetadata(this.app, link.url, this.plugin.settings, {
			skipCover,
		});
		this.decrementPending(key);

		const target =
			this.board.links.find((l) => l.id === id) ??
			this.board.links.find((l) => canonicalCompareKey(l.url) === key);
		if (!target) return false;

		target.loading = false;
		const updatedCover = Boolean(!skipCover && meta.cover && !target.noImage);
		const updatedFavicon = Boolean(meta.favicon && meta.favicon !== target.favicon);
		const updatedTitle = Boolean(meta.title && target.title === getDefaultTitle(target.url) && meta.title !== target.title);
		const updatedColor = Boolean(meta.themeColor && meta.themeColor !== target.color);

		if (updatedCover && meta.cover) target.cover = meta.cover;
		if (meta.favicon) target.favicon = meta.favicon;
		if (meta.themeColor) target.color = meta.themeColor;
		if (updatedTitle && meta.title) target.title = meta.title;

		this.persist();
		this.render();

		const gotAnything = updatedCover || updatedFavicon || updatedTitle || updatedColor;
		if (!silent) {
			new Notice(gotAnything ? t().noticePreviewUpdated : t().noticePreviewFailed);
		}
		return gotAnything;
	}

	public async loadMissingPreviews(): Promise<void> {
		const strings = t();
		if (!this.plugin.settings.fetchPreviews) {
			new Notice(strings.noticeBulkOffline);
			return;
		}
		if (this.bulkFetching) {
			new Notice(strings.noticeBulkInProgress);
			return;
		}

		const missingIds = this.board.links
			.filter((link) => !link.loading && ((!link.noImage && !link.cover) || !link.favicon))
			.map((link) => link.id);

		if (missingIds.length === 0) {
			new Notice(strings.noticeBulkAlreadyComplete);
			return;
		}

		const startFilePath = this.file?.path;
		this.bulkFetching = true;
		new Notice(strings.noticeBulkFetching(missingIds.length));

		let cursor = 0;
		let updatedCount = 0;

		const runWorker = async (): Promise<void> => {
			while (cursor < missingIds.length) {
				if (!this.contentEl.isConnected || this.file?.path !== startFilePath) return;
				const nextId = missingIds[cursor];
				cursor += 1;
				const ok = await this.refreshPreview(nextId, true, true);
				if (ok) updatedCount += 1;
			}
		};

		try {
			const workerCount = Math.min(BULK_PREVIEW_CONCURRENCY, missingIds.length);
			await Promise.all(Array.from({ length: workerCount }, () => runWorker()));
		} finally {
			this.bulkFetching = false;
		}

		if (!this.contentEl.isConnected || this.file?.path !== startFilePath) return;

		const doneStrings = t();
		new Notice(
			updatedCount > 0
				? doneStrings.noticeBulkDone(updatedCount, missingIds.length)
				: doneStrings.noticeBulkNoneLoaded
		);
	}

	private togglePin(id: string): void {
		const link = this.board.links.find((l) => l.id === id);
		if (!link) return;
		link.pinned = !link.pinned;
		if (this.filter === "pinned" && !this.board.links.some((l) => l.pinned)) {
			this.filter = "all";
		}
		this.persist();
		this.render();
		new Notice(link.pinned ? t().noticePinned : t().noticeUnpinned);
	}

	private removeLink(id: string): void {
		const index = this.board.links.findIndex((l) => l.id === id);
		if (index === -1) return;
		const [removed] = this.board.links.splice(index, 1);
		if (this.filter === "pinned" && !this.board.links.some((l) => l.pinned)) {
			this.filter = "all";
		}
		this.persist();
		this.render();

		// Offer quick undo right inside the notice
		const strings = t();
		const frag = document.createDocumentFragment();
		const wrap = document.createElement("span");
		wrap.className = "tidylinks-notice-row";
		wrap.appendText(`${strings.noticeRemoved} `);
		const undoBtn = document.createElement("button");
		undoBtn.type = "button";
		undoBtn.className = "tidylinks-notice-undo";
		undoBtn.textContent = strings.btnUndo;
		wrap.appendChild(undoBtn);
		frag.appendChild(wrap);

		const notice = new Notice(frag, 5000);
		undoBtn.addEventListener("click", () => {
			notice.hide();
			if (!this.board.groups.some((g) => g.id === removed.groupId)) {
				removed.groupId = this.getActiveDefaultGroupId();
			}
			const insertAt = Math.min(index, this.board.links.length);
			this.board.links.splice(insertAt, 0, { ...removed, loading: false });
			this.persist();
			this.render();
			new Notice(strings.noticeRestored);
		});
	}

	private openExternal(url: string): void {
		if (!isSafeHttpUrl(url)) return;
		window.open(url, "_blank", "noopener,noreferrer");
	}

	// --- Rendering ---
	private render(): void {
		if (!this.boardContentEl) return;
		this.syncTitle();

		const strings = t();
		const realCount = this.board.links.length;
		this.metaEl.setText(
			realCount === 0
				? strings.emptyBoardMeta
				: strings.boardMeta(realCount, this.board.groups.length)
		);

		this.gridBtnEl.toggleClass("is-active", this.board.view === "grid");
		this.listBtnEl.toggleClass("is-active", this.board.view === "list");

		const isEmpty = realCount === 0;
		this.toolbarEl.toggleClass("tidylinks-hidden", isEmpty);
		this.filterBarEl.toggleClass("tidylinks-hidden", isEmpty);
		if (!Platform.isMobile) {
			this.pasteHintEl.toggleClass("tidylinks-hidden", isEmpty);
		}

		this.renderFilters();
		this.renderBoardContent();
	}

	private renderFilters(): void {
		const strings = t();
		this.filterBarEl.empty();
		if (this.board.links.length === 0) return;

		const pinnedCount = this.board.links.filter((l) => l.pinned && !l.loading).length;
		const pills: Array<{ id: string; label: string }> = [
			{ id: "all", label: strings.filterAll },
			...(pinnedCount > 0 ? [{ id: "pinned", label: strings.filterPinned }] : []),
			...this.board.groups.map((g) => ({ id: g.id, label: g.name })),
		];

		for (const pill of pills) {
			const active = this.filter === pill.id;
			const btn = this.filterBarEl.createEl("button", {
				cls: active ? "tidylinks-pill is-active" : "tidylinks-pill",
				type: "button",
				text: pill.label,
			});
			btn.setAttribute("role", "tab");
			btn.setAttribute("aria-selected", String(active));
			btn.addEventListener("click", () => {
				this.filter = pill.id;
				this.renderFilters();
				this.renderBoardContent();
			});
		}
	}

	private renderBoardContent(): void {
		const strings = t();
		this.clearTouchDrag();
		this.boardContentEl.empty();

		if (this.board.links.length === 0) {
			const empty = this.boardContentEl.createDiv({ cls: "tidylinks-empty" });
			const iconBox = empty.createDiv({ cls: "tidylinks-empty-icon" });
			setIcon(iconBox, "link");
			empty.createEl("p", { cls: "tidylinks-empty-title", text: strings.emptyTitle });
			empty.createEl("p", { cls: "tidylinks-empty-sub", text: strings.emptySubtitle });
			const btn = empty.createEl("button", {
				cls: "tidylinks-btn tidylinks-btn-primary",
				type: "button",
				text: strings.emptyAddFirst,
			});
			btn.addEventListener("click", () => this.openAddModal());
			return;
		}

		const q = this.search.trim().toLowerCase();
		const filtered = this.board.links.filter((link) => {
			if (link.loading) return true;
			if (!q) return true;
			return `${link.title} ${link.note} ${link.url}`.toLowerCase().includes(q);
		});

		if (filtered.length === 0) {
			const noRes = this.boardContentEl.createDiv({ cls: "tidylinks-no-matches" });
			noRes.createEl("p", { cls: "tidylinks-no-matches-title", text: strings.noMatches(this.search) });
			const resetBtn = noRes.createEl("button", {
				cls: "tidylinks-link-btn",
				type: "button",
				text: strings.resetSearch,
			});
			resetBtn.addEventListener("click", () => {
				this.search = "";
				this.searchInputEl.value = "";
				this.renderBoardContent();
				this.searchInputEl.focus();
			});
			return;
		}

		if (this.filter === "pinned") {
			const pinned = filtered.filter((l) => l.pinned);
			this.renderSection("sec-pinned", strings.filterPinned, pinned, null, false);
		} else if (this.filter === "all") {
			const pinned = filtered.filter((l) => l.pinned && !l.loading);
			if (pinned.length > 0 && !q) {
				this.renderSection("sec-pinned", strings.filterPinned, pinned, "pinned", false);
			}
			for (const group of this.board.groups) {
				const items = filtered.filter((l) => l.groupId === group.id && (!l.pinned || Boolean(q)));
				if (q && items.length === 0) continue;
				this.renderSection(`sec-${group.id}`, group.name, items, group.id, true);
			}
		} else {
			const group = this.board.groups.find((g) => g.id === this.filter);
			if (group) {
				const items = filtered.filter((l) => l.groupId === group.id);
				this.renderSection(`sec-${group.id}`, group.name, items, group.id, true);
			}
		}
	}

	private renderSection(
		key: string,
		title: string,
		items: LinkItem[],
		dropGroupId: string | null,
		editableGroup: boolean
	): void {
		const strings = t();
		const isCollapsed = this.collapsed.has(key);
		const section = this.boardContentEl.createDiv({ cls: "tidylinks-section" });

		if (dropGroupId) {
			section.dataset.tlDropGroup = dropGroupId;
			section.addEventListener("dragover", (e) => {
				if (!this.dragId) return;
				if ((e.target as HTMLElement).closest("[data-tl-item]")) return;
				e.preventDefault();
				section.addClass("is-drop-target");
			});
			section.addEventListener("dragleave", (e) => {
				if (!section.contains(e.relatedTarget as Node | null)) {
					section.removeClass("is-drop-target");
				}
			});
			section.addEventListener("drop", (e) => {
				if (!this.dragId || (e.target as HTMLElement).closest("[data-tl-item]")) return;
				e.preventDefault();
				section.removeClass("is-drop-target");
				this.moveItemToSection(this.dragId, dropGroupId);
			});
		}

		const headerRow = section.createDiv({ cls: "tidylinks-section-header" });
		const toggleBtn = headerRow.createEl("button", { cls: "tidylinks-section-toggle", type: "button" });
		const chev = toggleBtn.createSpan({ cls: isCollapsed ? "tidylinks-chev is-collapsed" : "tidylinks-chev" });
		setIcon(chev, "chevron-down");
		toggleBtn.createSpan({ cls: "tidylinks-section-title", text: title });
		toggleBtn.createSpan({ cls: "tidylinks-section-count", text: String(items.length) });
		toggleBtn.addEventListener("click", () => {
			if (this.collapsed.has(key)) this.collapsed.delete(key);
			else this.collapsed.add(key);
			this.renderBoardContent();
		});

		if (editableGroup && dropGroupId) {
			toggleBtn.addEventListener("contextmenu", (e) => {
				e.preventDefault();
				this.openGroupMenu(e, dropGroupId);
			});
			const groupMenuBtn = headerRow.createEl("button", {
				cls: "tidylinks-section-more",
				type: "button",
			});
			groupMenuBtn.setAttribute("aria-label", strings.moreOptions);
			setIcon(groupMenuBtn, "more-horizontal");
			groupMenuBtn.addEventListener("click", (e) => {
				e.stopPropagation();
				this.openGroupMenu(e, dropGroupId);
			});
		}

		if (isCollapsed) return;

		if (items.length === 0) {
			section.createDiv({ cls: "tidylinks-group-empty", text: strings.emptyGroupHint });
			return;
		}

		if (this.board.view === "grid") {
			const grid = section.createDiv({ cls: "tidylinks-grid" });
			for (const item of items) {
				this.renderGridCard(grid, item);
			}
		} else {
			const list = section.createDiv({ cls: "tidylinks-list" });
			for (const item of items) {
				this.renderListRow(list, item);
			}
		}
	}

	private renderFavicon(parent: HTMLElement, link: LinkItem, sizeClass: "sm" | "md"): void {
		const domain = getDomain(link.url);
		const wrap = parent.createSpan({ cls: `tidylinks-favicon tidylinks-favicon-${sizeClass}` });
		wrap.style.setProperty("--tl-tint", link.color);

		const showMonogram = (): void => {
			wrap.empty();
			wrap.removeClass("has-img");
			wrap.setText(getGlyph(domain));
		};

		const src = resolveImageSrc(this.app, link.favicon);
		if (src) {
			wrap.addClass("has-img");
			const img = wrap.createEl("img", { cls: "tidylinks-favicon-img" });
			img.src = src;
			img.alt = "";
			img.loading = "lazy";
			img.addEventListener("error", showMonogram);
		} else {
			showMonogram();
		}
	}

	private renderCardPreview(card: HTMLElement, link: LinkItem): void {
		const domain = getDomain(link.url);
		const media = card.createDiv({ cls: "tidylinks-card-media" });
		media.style.setProperty("--tl-tint", link.color);

		const renderFallback = (): void => {
			media.empty();
			media.addClass("is-fallback");
			const badge = media.createDiv({ cls: "tidylinks-fallback-badge" });
			const favSrc = resolveImageSrc(this.app, link.favicon);
			if (favSrc) {
				badge.addClass("has-img");
				const img = badge.createEl("img", { cls: "tidylinks-fallback-fav" });
				img.src = favSrc;
				img.alt = "";
				img.loading = "lazy";
				img.addEventListener("error", () => {
					badge.empty();
					badge.removeClass("has-img");
					badge.setText(getGlyph(domain));
				});
			} else {
				badge.setText(getGlyph(domain));
			}
			media.createSpan({ cls: "tidylinks-fallback-domain", text: domain });
		};

		const coverSrc = !link.noImage ? resolveImageSrc(this.app, link.cover) : undefined;
		if (coverSrc) {
			const img = media.createEl("img", { cls: "tidylinks-card-img" });
			img.src = coverSrc;
			img.alt = link.title;
			img.loading = "lazy";
			img.addEventListener("error", renderFallback);
		} else {
			renderFallback();
		}
	}

	private renderItemActions(container: HTMLElement, link: LinkItem, variant: "card" | "row"): void {
		const strings = t();
		const bar = container.createDiv({
			cls: variant === "card" ? "tidylinks-card-actions" : "tidylinks-row-actions",
		});

		const pinBtn = bar.createEl("button", {
			cls: link.pinned ? "tidylinks-act-btn is-pinned" : "tidylinks-act-btn",
			type: "button",
		});
		pinBtn.setAttribute("aria-label", link.pinned ? strings.unpin : strings.pin);
		pinBtn.title = link.pinned ? strings.unpin : strings.pin;
		setIcon(pinBtn, link.pinned ? "pin-off" : "pin");
		pinBtn.addEventListener("click", (e) => {
			e.stopPropagation();
			this.togglePin(link.id);
		});

		if (Platform.isMobile) {
			const moreBtn = bar.createEl("button", { cls: "tidylinks-act-btn", type: "button" });
			moreBtn.setAttribute("aria-label", strings.moreOptions);
			setIcon(moreBtn, "more-horizontal");
			moreBtn.addEventListener("click", (e) => {
				e.stopPropagation();
				this.openItemMenu(e, link);
			});
			return;
		}

		const editBtn = bar.createEl("button", { cls: "tidylinks-act-btn", type: "button" });
		editBtn.setAttribute("aria-label", strings.edit);
		editBtn.title = strings.edit;
		setIcon(editBtn, "pencil");
		editBtn.addEventListener("click", (e) => {
			e.stopPropagation();
			this.openAddModal(link);
		});

		const delBtn = bar.createEl("button", { cls: "tidylinks-act-btn is-danger", type: "button" });
		delBtn.setAttribute("aria-label", strings.remove);
		delBtn.title = strings.remove;
		setIcon(delBtn, "trash-2");
		delBtn.addEventListener("click", (e) => {
			e.stopPropagation();
			this.removeLink(link.id);
		});
	}

	private attachItemDragAndEvents(el: HTMLElement, link: LinkItem): void {
		el.dataset.tlItem = link.id;
		if (!Platform.isMobile) {
			el.draggable = true;
			el.addEventListener("dragstart", (e) => {
				this.dragId = link.id;
				el.addClass("is-dragging");
				if (e.dataTransfer) {
					e.dataTransfer.effectAllowed = "move";
					e.dataTransfer.setData("text/plain", link.url);
				}
			});
			el.addEventListener("dragend", () => {
				this.dragId = null;
				this.boardContentEl
					.querySelectorAll(".is-dragging, .is-drop-target")
					.forEach((node) => node.removeClass("is-dragging", "is-drop-target"));
			});
			el.addEventListener("dragover", (e) => {
				if (!this.dragId || this.dragId === link.id) return;
				e.preventDefault();
				el.addClass("is-drop-target");
			});
			el.addEventListener("dragleave", () => el.removeClass("is-drop-target"));
			el.addEventListener("drop", (e) => {
				if (!this.dragId || this.dragId === link.id) return;
				e.preventDefault();
				el.removeClass("is-drop-target");
				this.reorderItem(this.dragId, link.id);
			});
		}

		this.setupTouchDrag(el, link);

		el.addEventListener("click", () => {
			if (this.touchDrag || Date.now() < this.suppressClickUntil) return;
			this.openExternal(link.url);
		});
		el.addEventListener("auxclick", (e) => {
			if (e.button === 1) {
				e.preventDefault();
				this.openExternal(link.url);
			}
		});
		el.addEventListener("contextmenu", (e) => {
			if (this.touchDrag || Date.now() < this.suppressClickUntil) {
				e.preventDefault();
				return;
			}
			e.preventDefault();
			this.openItemMenu(e, link);
		});
	}

	private setupTouchDrag(el: HTMLElement, link: LinkItem): void {
		let pending: { touchId: number; startX: number; startY: number } | null = null;

		const cancelPending = (): void => {
			this.cancelTouchHold?.();
			this.cancelTouchHold = null;
			pending = null;
		};

		const updateDropTargetAt = (clientX: number, clientY: number): void => {
			const drag = this.touchDrag;
			if (!drag) return;

			if (drag.dropTarget) {
				drag.dropTarget.el.removeClass("is-drop-target");
				drag.dropTarget = null;
			}

			const hit = this.contentEl.ownerDocument.elementFromPoint(clientX, clientY);
			if (!hit || !this.boardContentEl.contains(hit)) return;

			const targetItem = hit.closest<HTMLElement>("[data-tl-item]");
			if (targetItem && targetItem.dataset.tlItem && targetItem.dataset.tlItem !== drag.id) {
				targetItem.addClass("is-drop-target");
				drag.dropTarget = { kind: "item", id: targetItem.dataset.tlItem, el: targetItem };
				return;
			}

			const targetSection = hit.closest<HTMLElement>(".tidylinks-section[data-tl-drop-group]");
			if (targetSection && targetSection.dataset.tlDropGroup) {
				targetSection.addClass("is-drop-target");
				drag.dropTarget = { kind: "section", groupId: targetSection.dataset.tlDropGroup, el: targetSection };
			}
		};

		el.addEventListener(
			"touchstart",
			(e: TouchEvent) => {
				if (e.touches.length !== 1) {
					this.clearTouchDrag();
					return;
				}
				if (this.touchDrag) return;
				const target = e.target as HTMLElement | null;
				if (target?.closest("button, input, a")) return;

				cancelPending();
				const touch = e.touches[0];
				pending = { touchId: touch.identifier, startX: touch.clientX, startY: touch.clientY };

				const timer = window.setTimeout(() => {
					const hold = pending;
					pending = null;
					this.cancelTouchHold = null;
					if (!hold || !this.contentEl.contains(el)) return;

					const rect = el.getBoundingClientRect();
					const ghost = this.contentEl.ownerDocument.body.createDiv({ cls: "tidylinks-touch-ghost" });
					ghost.style.width = `${Math.min(rect.width, 280)}px`;
					ghost.style.transform = `translate3d(${rect.left}px, ${rect.top}px, 0)`;
					const ghostTitle = ghost.createSpan({ cls: "tidylinks-touch-ghost-title", text: link.title });
					ghostTitle.setAttribute("aria-hidden", "true");
					ghost.createSpan({ cls: "tidylinks-touch-ghost-domain", text: getDomain(link.url) });

					el.addClass("is-dragging");
					this.contentEl.addClass("is-touch-dragging");
					this.touchDrag = {
						id: link.id,
						touchId: hold.touchId,
						sourceEl: el,
						ghostEl: ghost,
						offsetX: Math.min(hold.startX - rect.left, 140),
						offsetY: Math.min(hold.startY - rect.top, 28),
						dropTarget: null,
					};

					if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
						navigator.vibrate(15);
					}
				}, TOUCH_HOLD_MS);

				this.cancelTouchHold = () => {
					window.clearTimeout(timer);
					pending = null;
				};
			},
			{ passive: true }
		);

		el.addEventListener(
			"touchmove",
			(e: TouchEvent) => {
				if (pending) {
					const touch = Array.from(e.touches).find((item) => item.identifier === pending?.touchId);
					if (
						!touch ||
						Math.hypot(touch.clientX - pending.startX, touch.clientY - pending.startY) > TOUCH_MOVE_CANCEL_PX
					) {
						cancelPending();
					}
				}

				const drag = this.touchDrag;
				if (!drag || drag.sourceEl !== el) return;

				const touch = Array.from(e.touches).find((item) => item.identifier === drag.touchId);
				if (!touch || e.touches.length !== 1) {
					this.clearTouchDrag();
					return;
				}

				if (e.cancelable) e.preventDefault();

				const x = touch.clientX - drag.offsetX;
				const y = touch.clientY - drag.offsetY;
				drag.ghostEl.style.transform = `translate3d(${x}px, ${y}px, 0)`;

				const viewRect = this.contentEl.getBoundingClientRect();
				if (touch.clientY < viewRect.top + 64) {
					this.contentEl.scrollTop -= 18;
				} else if (touch.clientY > viewRect.bottom - 64) {
					this.contentEl.scrollTop += 18;
				}

				updateDropTargetAt(touch.clientX, touch.clientY);
			},
			{ passive: false }
		);

		el.addEventListener(
			"touchend",
			(e: TouchEvent) => {
				cancelPending();
				const drag = this.touchDrag;
				if (!drag || drag.sourceEl !== el) return;

				const touch = Array.from(e.changedTouches).find((item) => item.identifier === drag.touchId);
				if (!touch) return;
				if (e.cancelable) e.preventDefault();

				updateDropTargetAt(touch.clientX, touch.clientY);
				const finalTarget = drag.dropTarget;
				const draggedId = drag.id;
				this.clearTouchDrag();

				if (finalTarget?.kind === "item") {
					this.reorderItem(draggedId, finalTarget.id);
				} else if (finalTarget?.kind === "section") {
					this.moveItemToSection(draggedId, finalTarget.groupId);
				}
			},
			{ passive: false }
		);

		el.addEventListener("touchcancel", () => {
			cancelPending();
			if (this.touchDrag?.sourceEl === el) {
				this.clearTouchDrag();
			}
		});
	}

	private clearTouchDrag(): void {
		this.cancelTouchHold?.();
		this.cancelTouchHold = null;
		const drag = this.touchDrag;
		if (!drag) return;
		this.touchDrag = null;
		drag.dropTarget?.el.removeClass("is-drop-target");
		drag.sourceEl.removeClass("is-dragging");
		drag.ghostEl.remove();
		this.contentEl.removeClass("is-touch-dragging");
		this.suppressClickUntil = Date.now() + 600;
	}

	private moveItemToSection(draggedId: string, dropGroupId: string): void {
		const dragged = this.board.links.find((l) => l.id === draggedId);
		if (!dragged) return;
		if (dropGroupId === "pinned") {
			dragged.pinned = true;
		} else {
			dragged.pinned = false;
			dragged.groupId = dropGroupId;
		}
		this.persist();
		this.render();
	}

	private reorderItem(fromId: string, toId: string): void {
		const fromIdx = this.board.links.findIndex((l) => l.id === fromId);
		const toIdx = this.board.links.findIndex((l) => l.id === toId);
		if (fromIdx === -1 || toIdx === -1) return;

		const target = this.board.links[toIdx];
		const [moved] = this.board.links.splice(fromIdx, 1);
		moved.groupId = target.groupId;
		if (this.filter === "all" && !this.search.trim()) {
			moved.pinned = target.pinned;
		}
		this.board.links.splice(toIdx, 0, moved);
		this.persist();
		this.render();
	}

	private renderGridCard(grid: HTMLElement, link: LinkItem): void {
		if (link.loading) {
			const skel = grid.createDiv({ cls: "tidylinks-card tidylinks-card-skeleton" });
			skel.createDiv({ cls: "tidylinks-card-media tidylinks-skel" });
			const body = skel.createDiv({ cls: "tidylinks-card-body" });
			body.createDiv({ cls: "tidylinks-skel tidylinks-skel-line-lg" });
			body.createDiv({ cls: "tidylinks-skel tidylinks-skel-line-sm" });
			return;
		}

		const domain = getDomain(link.url);
		const card = grid.createEl("article", { cls: "tidylinks-card" });
		card.title = link.url;

		this.renderCardPreview(card, link);
		this.renderItemActions(card, link, "card");

		const body = card.createDiv({ cls: "tidylinks-card-body" });
		body.createEl("h4", { cls: "tidylinks-card-title", text: link.title });
		if (link.note) {
			body.createEl("p", { cls: "tidylinks-card-note", text: link.note });
		}

		const foot = body.createDiv({ cls: "tidylinks-card-foot" });
		this.renderFavicon(foot, link, "sm");
		foot.createSpan({ cls: "tidylinks-card-domain", text: domain });

		this.attachItemDragAndEvents(card, link);
	}

	private renderListRow(list: HTMLElement, link: LinkItem): void {
		if (link.loading) {
			const skel = list.createDiv({ cls: "tidylinks-row" });
			skel.createDiv({ cls: "tidylinks-skel tidylinks-skel-icon" });
			skel.createDiv({ cls: "tidylinks-skel tidylinks-skel-line-md" });
			return;
		}

		const domain = getDomain(link.url);
		const row = list.createEl("article", { cls: "tidylinks-row" });
		row.title = link.url;

		this.renderFavicon(row, link, "md");

		const main = row.createDiv({ cls: "tidylinks-row-main" });
		const titleLine = main.createDiv({ cls: "tidylinks-row-title-line" });
		titleLine.createSpan({ cls: "tidylinks-row-title", text: link.title });
		if (link.pinned) {
			const pinMark = titleLine.createSpan({ cls: "tidylinks-row-pin" });
			setIcon(pinMark, "pin");
		}
		if (link.note) {
			main.createEl("p", { cls: "tidylinks-row-note", text: link.note.replace(/\r?\n/g, " ") });
		}
		main.createSpan({ cls: "tidylinks-row-domain-sub", text: domain });

		row.createSpan({ cls: "tidylinks-row-domain", text: domain });
		this.renderItemActions(row, link, "row");

		this.attachItemDragAndEvents(row, link);
	}
}

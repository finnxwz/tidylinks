import {
	MarkdownView,
	Notice,
	Plugin,
	TAbstractFile,
	TFile,
	TFolder,
	normalizePath,
	type WorkspaceLeaf,
	type WorkspaceWindow,
} from "obsidian";
import { DEFAULT_LANGUAGE, isLanguageCode, setLanguage, t } from "./i18n";
import { hasTidyLinksFrontmatter, parseBoard, serializeBoard, stripTidyLinksFrontmatter } from "./parser";
import { TidyLinksSettingTab } from "./settings";
import { DEFAULT_SETTINGS, VIEW_TYPE_TIDYLINKS, type TidyLinksSettings } from "./types";
import { TidyLinksView } from "./view";

const ASSET_FOLDER_HIDDEN_CLASS = "tidylinks-asset-folder-hidden";
const FILE_EXPLORER_VIEW_TYPE = "file-explorer";

export default class TidyLinksPlugin extends Plugin {
	settings: TidyLinksSettings = { ...DEFAULT_SETTINGS };

	/** Leaves where the user explicitly chose "Open as Markdown" for a specific file path */
	private readonly markdownBypass = new WeakMap<WorkspaceLeaf, string>();
	/** Guards against overlapping view-state transitions on the same leaf */
	private readonly switchingLeaves = new WeakSet<WorkspaceLeaf>();
	/** Observers keeping the asset folder hidden in file explorer views without injecting <style> tags */
	private readonly explorerObservers = new Map<HTMLElement, MutationObserver>();
	private readonly trackedDocuments = new Set<Document>();
	private isUnloaded = false;

	async onload(): Promise<void> {
		this.isUnloaded = false;
		await this.loadSettings();
		this.syncAssetFolderVisibility();

		this.registerView(VIEW_TYPE_TIDYLINKS, (leaf) => new TidyLinksView(leaf, this));
		this.addSettingTab(new TidyLinksSettingTab(this.app, this));

		const strings = t();

		this.addCommand({
			id: "create-board",
			name: strings.cmdCreateBoard,
			callback: () => {
				const active = this.app.workspace.getActiveFile();
				const folder = active?.parent ?? this.app.vault.getRoot();
				void this.createNewBoard(folder);
			},
		});

		this.addCommand({
			id: "convert-to-board",
			name: strings.cmdConvertToBoard,
			checkCallback: (checking) => {
				const view = this.app.workspace.getActiveViewOfType(MarkdownView);
				if (!view?.file) return false;
				if (this.isBoardCached(view.file)) return false;
				if (!checking) void this.convertNoteToBoard(view.file, view.leaf);
				return true;
			},
		});

		this.addCommand({
			id: "open-as-board",
			name: strings.cmdOpenAsBoard,
			checkCallback: (checking) => {
				const view = this.app.workspace.getActiveViewOfType(MarkdownView);
				if (!view?.file) return false;
				if (!this.isBoardCached(view.file)) return false;
				if (!checking) void this.openLeafAsBoard(view.leaf, view.file);
				return true;
			},
		});

		this.addCommand({
			id: "open-as-markdown",
			name: strings.cmdOpenAsMarkdown,
			checkCallback: (checking) => {
				const view = this.app.workspace.getActiveViewOfType(TidyLinksView);
				if (!view?.file) return false;
				if (!checking) void this.openLeafAsMarkdown(view.leaf, view.file);
				return true;
			},
		});

		this.addCommand({
			id: "convert-to-markdown",
			name: strings.cmdConvertToMarkdown,
			checkCallback: (checking) => {
				const view = this.app.workspace.getActiveViewOfType(TidyLinksView);
				if (!view?.file) return false;
				if (!checking) void this.convertBoardToMarkdown(view.file, view.leaf);
				return true;
			},
		});

		this.addCommand({
			id: "add-link",
			name: strings.cmdAddLink,
			checkCallback: (checking) => {
				const view = this.app.workspace.getActiveViewOfType(TidyLinksView);
				if (!view) return false;
				if (!checking) view.openAddModal();
				return true;
			},
		});

		this.addCommand({
			id: "load-missing-previews",
			name: strings.cmdLoadMissingPreviews,
			checkCallback: (checking) => {
				const view = this.app.workspace.getActiveViewOfType(TidyLinksView);
				if (!view) return false;
				if (!checking) void view.loadMissingPreviews();
				return true;
			},
		});

		// Explorer & tab header context menus
		this.registerEvent(
			this.app.workspace.on("file-menu", (menu, file: TAbstractFile, _source, leaf) => {
				const s = t();
				if (file instanceof TFolder) {
					menu.addItem((item) =>
						item
							.setTitle(s.menuCreateBoardInFolder)
							.setIcon("bookmark")
							.onClick(() => void this.createNewBoard(file))
					);
					return;
				}
				if (!(file instanceof TFile) || file.extension !== "md") return;

				if (this.isBoardCached(file)) {
					if (leaf && leaf.view instanceof MarkdownView) {
						menu.addItem((item) =>
							item
								.setTitle(s.cmdOpenAsBoard)
								.setIcon("bookmark")
								.onClick(() => void this.openLeafAsBoard(leaf, file))
						);
					}
					return;
				}

				menu.addItem((item) =>
					item
						.setTitle(s.menuConvertToBoard)
						.setIcon("bookmark")
						.onClick(() => void this.convertNoteToBoard(file, leaf))
				);
			})
		);

		// Automatically display Markdown files marked `tidylinks: true` in TidyLinksView
		this.registerEvent(
			this.app.workspace.on("active-leaf-change", (leaf) => {
				if (leaf) void this.maybeUpgradeLeaf(leaf);
			})
		);

		this.registerEvent(
			this.app.workspace.on("file-open", () => {
				const view = this.app.workspace.getActiveViewOfType(MarkdownView);
				if (view) void this.maybeUpgradeLeaf(view.leaf);
			})
		);

		this.registerEvent(
			this.app.workspace.on("layout-change", () => {
				if (!this.isUnloaded) this.syncAssetFolderVisibility();
			})
		);

		this.registerEvent(
			this.app.workspace.on("window-open", (_win: WorkspaceWindow, windowObj: Window) => {
				if (this.isUnloaded) return;
				this.trackedDocuments.add(windowObj.document);
				this.syncAssetFolderVisibility();
			})
		);

		this.registerEvent(
			this.app.workspace.on("window-close", (_win: WorkspaceWindow, windowObj: Window) => {
				this.cleanupDocument(windowObj.document);
			})
		);

		// Cleanly upgrade any board tabs that were already open on startup
		this.app.workspace.onLayoutReady(() => {
			if (this.isUnloaded) return;
			this.syncAssetFolderVisibility();
			this.app.workspace.iterateAllLeaves((leaf) => {
				void this.maybeUpgradeLeaf(leaf);
			});
		});
	}

	onunload(): void {
		this.isUnloaded = true;
		for (const observer of this.explorerObservers.values()) {
			observer.disconnect();
		}
		this.explorerObservers.clear();
		for (const doc of Array.from(this.trackedDocuments)) {
			this.cleanupDocument(doc);
		}
		this.trackedDocuments.clear();
	}

	async loadSettings(): Promise<void> {
		const loaded = (await this.loadData()) as Partial<TidyLinksSettings> | null;
		this.settings = {
			...DEFAULT_SETTINGS,
			...(loaded ?? {}),
			language: isLanguageCode(loaded?.language) ? loaded.language : DEFAULT_LANGUAGE,
		};
		setLanguage(this.settings.language);
	}

	async saveSettings(): Promise<void> {
		setLanguage(this.settings.language);
		await this.saveData(this.settings);
		this.syncAssetFolderVisibility();
		this.refreshOpenViews();
	}

	private refreshOpenViews(): void {
		for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE_TIDYLINKS)) {
			if (leaf.view instanceof TidyLinksView) {
				leaf.view.refreshLanguage();
			}
		}
	}

	private cleanupDocument(doc: Document): void {
		for (const el of Array.from(doc.querySelectorAll(`.${ASSET_FOLDER_HIDDEN_CLASS}`))) {
			el.classList.remove(ASSET_FOLDER_HIDDEN_CLASS);
		}
		for (const [container, observer] of Array.from(this.explorerObservers.entries())) {
			if (container.ownerDocument === doc) {
				observer.disconnect();
				this.explorerObservers.delete(container);
			}
		}
		this.trackedDocuments.delete(doc);
	}

	private syncAssetFolderVisibility(): void {
		if (this.isUnloaded) return;
		const activeContainers = new Set<HTMLElement>();
		const targetFolder = normalizePath(this.settings.assetFolder.trim() || "_tidylinks-assets");
		const shouldHide = this.settings.hideAssetFolder;

		this.trackedDocuments.add(document);

		for (const leaf of this.app.workspace.getLeavesOfType(FILE_EXPLORER_VIEW_TYPE)) {
			const container = leaf.view.containerEl;
			activeContainers.add(container);
			this.trackedDocuments.add(container.ownerDocument);

			if (!this.explorerObservers.has(container)) {
				const observer = new MutationObserver(() => {
					if (!this.isUnloaded) {
						this.applyAssetFolderClasses(
							container,
							normalizePath(this.settings.assetFolder.trim() || "_tidylinks-assets"),
							this.settings.hideAssetFolder
						);
					}
				});
				observer.observe(container, {
					childList: true,
					subtree: true,
					attributes: true,
					attributeFilter: ["data-path"],
				});
				this.explorerObservers.set(container, observer);
			}

			this.applyAssetFolderClasses(container, targetFolder, shouldHide);
		}

		for (const [container, observer] of Array.from(this.explorerObservers.entries())) {
			if (!activeContainers.has(container) || !container.isConnected) {
				observer.disconnect();
				this.explorerObservers.delete(container);
			}
		}
	}

	private applyAssetFolderClasses(container: HTMLElement, targetFolder: string, shouldHide: boolean): void {
		const folders = container.querySelectorAll(".nav-folder");
		for (let i = 0; i < folders.length; i += 1) {
			const folderEl = folders[i];
			const titleEl = folderEl.querySelector(":scope > .nav-folder-title");
			const path = titleEl?.getAttribute("data-path");
			const isMatch = shouldHide && typeof path === "string" && normalizePath(path) === targetFolder;
			folderEl.classList.toggle(ASSET_FOLDER_HIDDEN_CLASS, isMatch);
		}
	}

	private isBoardCached(file: TFile): boolean {
		const cache = this.app.metadataCache.getFileCache(file);
		return cache?.frontmatter?.tidylinks === true;
	}

	private async isBoardFile(file: TFile): Promise<boolean> {
		const cache = this.app.metadataCache.getFileCache(file);
		if (cache !== null) {
			return cache.frontmatter?.tidylinks === true;
		}
		try {
			const content = await this.app.vault.cachedRead(file);
			return hasTidyLinksFrontmatter(content);
		} catch {
			return false;
		}
	}

	private async maybeUpgradeLeaf(leaf: WorkspaceLeaf): Promise<void> {
		if (this.switchingLeaves.has(leaf)) return;
		if (!(leaf.view instanceof MarkdownView)) return;
		const file = leaf.view.file;
		if (!file || file.extension !== "md") return;

		const bypassedPath = this.markdownBypass.get(leaf);
		if (bypassedPath === file.path) return;
		if (bypassedPath && bypassedPath !== file.path) {
			this.markdownBypass.delete(leaf);
		}

		const isBoard = await this.isBoardFile(file);
		if (!isBoard) return;

		// Re-check after await in case user navigated away or switched manually
		if (this.markdownBypass.get(leaf) === file.path) return;
		if (!(leaf.view instanceof MarkdownView) || leaf.view.file?.path !== file.path) return;

		await this.openLeafAsBoard(leaf, file);
	}

	public async openLeafAsBoard(leaf: WorkspaceLeaf, file: TFile): Promise<void> {
		if (this.switchingLeaves.has(leaf)) return;
		this.markdownBypass.delete(leaf);
		this.switchingLeaves.add(leaf);
		try {
			await leaf.setViewState({
				type: VIEW_TYPE_TIDYLINKS,
				state: { file: file.path },
			});
		} finally {
			this.switchingLeaves.delete(leaf);
		}
	}

	public async openLeafAsMarkdown(leaf: WorkspaceLeaf, file: TFile): Promise<void> {
		if (this.switchingLeaves.has(leaf)) return;
		this.markdownBypass.set(leaf, file.path);
		this.switchingLeaves.add(leaf);
		try {
			await leaf.setViewState({
				type: "markdown",
				state: { file: file.path, mode: "source" },
			});
		} finally {
			this.switchingLeaves.delete(leaf);
		}
	}

	public async createNewBoard(folder: TFolder): Promise<void> {
		const strings = t();
		const base = strings.newBoardName;
		const prefix = folder.isRoot() ? "" : `${folder.path}/`;

		let path = normalizePath(`${prefix}${base}.md`);
		let counter = 1;
		while (this.app.vault.getAbstractFileByPath(path) !== null) {
			counter += 1;
			path = normalizePath(`${prefix}${base} ${counter}.md`);
		}

		const initial = serializeBoard({
			frontmatterLines: [],
			view: this.settings.defaultView,
			groups: [{ id: "g-init", name: strings.defaultGroup }],
			links: [],
			extraMarkdown: "",
		});

		const file = await this.app.vault.create(path, initial);
		const leaf = this.app.workspace.getLeaf(false);
		await this.openLeafAsBoard(leaf, file);
	}

	public async convertNoteToBoard(file: TFile, leaf?: WorkspaceLeaf): Promise<void> {
		const strings = t();
		const raw = await this.app.vault.read(file);
		if (hasTidyLinksFrontmatter(raw)) {
			new Notice(strings.noticeAlreadyBoard);
			if (leaf) await this.openLeafAsBoard(leaf, file);
			return;
		}

		const parsed = parseBoard(raw, this.settings.defaultView, strings.defaultGroup);
		const serialized = serializeBoard(parsed);
		await this.app.vault.modify(file, serialized);

		const targetLeaf = leaf ?? this.app.workspace.getLeaf(false);
		await this.openLeafAsBoard(targetLeaf, file);

		new Notice(parsed.extraMarkdown.length > 0 ? strings.noticeConvertedWithExtra : strings.noticeConverted);
	}

	public async convertBoardToMarkdown(file: TFile, leaf?: WorkspaceLeaf): Promise<void> {
		const strings = t();
		const raw = await this.app.vault.read(file);
		if (!hasTidyLinksFrontmatter(raw)) {
			new Notice(strings.noticeNotABoard);
			return;
		}

		const cleaned = stripTidyLinksFrontmatter(raw);
		await this.app.vault.modify(file, cleaned);

		const targetLeaf = leaf ?? this.app.workspace.getLeaf(false);
		await this.openLeafAsMarkdown(targetLeaf, file);
		new Notice(strings.noticeConvertedBack);
	}
}

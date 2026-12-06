import { DEFAULT_LANGUAGE, type LanguageCode } from "./i18n";

export const VIEW_TYPE_TIDYLINKS = "tidylinks-view";

export type BoardViewMode = "grid" | "list";

export interface LinkGroup {
	id: string;
	name: string;
}

export interface LinkItem {
	id: string;
	url: string;
	title: string;
	note: string;
	groupId: string;
	pinned: boolean;
	/** Vault-relative path to a cached cover image, or remote https URL */
	cover?: string;
	/** Vault-relative path to a cached favicon, or remote https URL */
	favicon?: string;
	/** Deterministic or custom hex accent for the fallback card and monogram */
	color: string;
	/** User explicitly wants the calm domain fallback instead of a preview image */
	noImage?: boolean;
	/** Transient UI-only flag while metadata is being fetched */
	loading?: boolean;
}

export interface BoardData {
	/** Preserved frontmatter lines (excluding leading/trailing `---`, `tidylinks`, and `view`) */
	frontmatterLines: string[];
	view: BoardViewMode;
	groups: LinkGroup[];
	links: LinkItem[];
	/** Preserved non-link Markdown lines from converted notes so no text is ever lost */
	extraMarkdown: string;
}

export interface TidyLinksSettings {
	language: LanguageCode;
	defaultView: BoardViewMode;
	fetchPreviews: boolean;
	cacheImagesLocally: boolean;
	assetFolder: string;
	hideAssetFolder: boolean;
	stripTracking: boolean;
	fetchTimeoutSeconds: number;
}

export const DEFAULT_SETTINGS: TidyLinksSettings = {
	language: DEFAULT_LANGUAGE,
	defaultView: "grid",
	fetchPreviews: true,
	cacheImagesLocally: true,
	assetFolder: "_tidylinks-assets",
	hideAssetFolder: true,
	stripTracking: true,
	fetchTimeoutSeconds: 5,
};

export interface PersistedLinkMeta {
	pinned?: boolean;
	cover?: string;
	favicon?: string;
	color?: string;
	noImage?: boolean;
}

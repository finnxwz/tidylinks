import { TFile, TFolder, normalizePath, requestUrl, type App } from "obsidian";
import { hasTidyLinksFrontmatter, parseBoard } from "./parser";
import { VIEW_TYPE_TIDYLINKS, type TidyLinksSettings } from "./types";
import { isSafeHttpUrl } from "./url";

const MAX_COVER_BYTES = 2.5 * 1024 * 1024; // 2.5 MB
export const MAX_CUSTOM_COVER_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_FAVICON_BYTES = 256 * 1024; // 256 KB
const MAX_HTML_CHARS = 512 * 1024;

export interface FetchedMetadata {
	title?: string;
	cover?: string;
	favicon?: string;
	themeColor?: string;
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
	return new Promise<T>((resolve, reject) => {
		const timer = window.setTimeout(() => {
			reject(new Error("Request timed out"));
		}, timeoutMs);

		promise.then(
			(value) => {
				window.clearTimeout(timer);
				resolve(value);
			},
			(err: unknown) => {
				window.clearTimeout(timer);
				reject(err instanceof Error ? err : new Error(String(err)));
			}
		);
	});
}

function resolveRelativeUrl(candidate: string | null | undefined, baseUrl: string): string | undefined {
	if (!candidate) return undefined;
	const trimmed = candidate.trim();
	if (!trimmed) return undefined;
	try {
		const resolved = new URL(trimmed, baseUrl).toString();
		return isSafeHttpUrl(resolved) ? resolved : undefined;
	} catch {
		return undefined;
	}
}

function getMetaContent(doc: Document, selectors: string[]): string | undefined {
	for (const selector of selectors) {
		const el = doc.querySelector(selector);
		const value = el?.getAttribute("content")?.trim();
		if (value) return value;
	}
	return undefined;
}

const JUNK_IMAGE_RE =
	/(?:^|[\W_])(logo|icon|favicon|avatar|emoji|spinner|loader|pixel|spacer|badge|tracking|analytics|gravatar|sprite|placeholder)(?:$|[\W_])/i;

function isRasterImageUrl(url: string): boolean {
	try {
		const path = new URL(url).pathname.toLowerCase();
		if (path.endsWith(".svg") || path.endsWith(".ico")) return false;
	} catch {
		return false;
	}
	return true;
}

function normalizeThemeHex(raw: string | undefined): string | undefined {
	if (!raw) return undefined;
	let value = raw.trim();
	const short = value.match(/^#([0-9a-fA-F]{3})$/);
	if (short) {
		const [r, g, b] = short[1].split("");
		value = `#${r}${r}${g}${g}${b}${b}`;
	}
	if (!/^#[0-9a-fA-F]{6}$/.test(value)) return undefined;

	// Skip near-white or near-black page-chrome colors so tinted fallbacks stay readable
	const r = parseInt(value.slice(1, 3), 16) / 255;
	const g = parseInt(value.slice(3, 5), 16) / 255;
	const b = parseInt(value.slice(5, 7), 16) / 255;
	const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
	if (luminance > 0.9 || luminance < 0.07) return undefined;

	return value.toLowerCase();
}

function collectJsonLdImages(node: unknown, out: string[], depth = 0): void {
	if (!node || depth > 5 || out.length >= 6) return;
	if (typeof node === "string") {
		out.push(node);
		return;
	}
	if (Array.isArray(node)) {
		for (const item of node) collectJsonLdImages(item, out, depth + 1);
		return;
	}
	if (typeof node === "object") {
		const obj = node as Record<string, unknown>;
		if (obj.image) {
			if (typeof obj.image === "string") out.push(obj.image);
			else if (Array.isArray(obj.image)) collectJsonLdImages(obj.image, out, depth + 1);
			else if (typeof obj.image === "object" && typeof (obj.image as Record<string, unknown>).url === "string") {
				out.push((obj.image as Record<string, unknown>).url as string);
			}
		}
		if (typeof obj.thumbnailUrl === "string") {
			out.push(obj.thumbnailUrl);
		}
		if (Array.isArray(obj["@graph"])) {
			collectJsonLdImages(obj["@graph"], out, depth + 1);
		}
	}
}

function extractJsonLdCover(doc: Document, pageUrl: string): string | undefined {
	const scripts = Array.from(doc.querySelectorAll('script[type="application/ld+json"]')).slice(0, 5);
	const rawUrls: string[] = [];
	for (const script of scripts) {
		const text = script.textContent?.trim();
		if (!text) continue;
		try {
			collectJsonLdImages(JSON.parse(text), rawUrls);
		} catch {
			// Ignore malformed JSON-LD blocks
		}
	}
	for (const candidate of rawUrls) {
		const resolved = resolveRelativeUrl(candidate, pageUrl);
		if (resolved && isRasterImageUrl(resolved) && !JUNK_IMAGE_RE.test(resolved)) {
			return resolved;
		}
	}
	return undefined;
}

function extractBodyCover(doc: Document, pageUrl: string): string | undefined {
	const imgs = Array.from(doc.querySelectorAll("img")).slice(0, 40);
	let bestUrl: string | undefined;
	let bestScore = -10;

	for (let i = 0; i < imgs.length; i += 1) {
		const img = imgs[i];
		const rawSrc =
			img.getAttribute("src") ||
			img.getAttribute("data-src") ||
			img.getAttribute("data-lazy-src");
		const resolved = resolveRelativeUrl(rawSrc, pageUrl);
		if (!resolved || !isRasterImageUrl(resolved)) continue;

		const alt = img.getAttribute("alt") ?? "";
		const cls = img.getAttribute("class") ?? "";
		if (JUNK_IMAGE_RE.test(resolved) || JUNK_IMAGE_RE.test(alt) || JUNK_IMAGE_RE.test(cls)) {
			continue;
		}

		const width = Number.parseInt(img.getAttribute("width") ?? "", 10);
		const height = Number.parseInt(img.getAttribute("height") ?? "", 10);
		if ((!Number.isNaN(width) && width < 200) || (!Number.isNaN(height) && height < 120)) {
			continue;
		}

		let score = -i * 0.5;
		if (img.getAttribute("fetchpriority")?.toLowerCase() === "high") score += 40;
		if (img.closest("main, article")) score += 25;
		if (img.closest("header, nav, footer")) score -= 25;

		if (!Number.isNaN(width) && !Number.isNaN(height) && width >= 400 && height >= 200) {
			const ratio = width / height;
			if (ratio >= 0.7 && ratio <= 3.0) score += 20;
		} else if (!Number.isNaN(width) && width >= 240) {
			score += 10;
		}

		if (score > bestScore) {
			bestScore = score;
			bestUrl = resolved;
		}
	}

	return bestUrl;
}

function extractFavicon(doc: Document, pageUrl: string): string | undefined {
	const links = Array.from(
		doc.querySelectorAll(
			'link[rel="apple-touch-icon"], link[rel="icon"][sizes="32x32"], link[rel="icon"][sizes="64x64"], link[rel="icon"], link[rel="shortcut icon"]'
		)
	);
	// Prefer raster favicons over .svg so local caching succeeds cleanly
	for (const el of links) {
		const resolved = resolveRelativeUrl(el.getAttribute("href"), pageUrl);
		if (resolved && !new URL(resolved).pathname.toLowerCase().endsWith(".svg")) {
			return resolved;
		}
	}
	return resolveRelativeUrl("/favicon.ico", pageUrl);
}

function extractFromHtml(html: string, pageUrl: string): FetchedMetadata {
	const clipped = html.length > MAX_HTML_CHARS ? html.slice(0, MAX_HTML_CHARS) : html;
	const parser = new DOMParser();
	const doc = parser.parseFromString(clipped, "text/html");

	const ogTitle = getMetaContent(doc, [
		'meta[property="og:title"]',
		'meta[name="twitter:title"]',
		'meta[name="title"]',
	]);
	const docTitle = doc.querySelector("title")?.textContent?.trim();
	const rawTitle = ogTitle || docTitle;
	const title = rawTitle ? rawTitle.replace(/\s+/g, " ").trim().slice(0, 200) : undefined;

	const rawMetaCover = getMetaContent(doc, [
		'meta[property="og:image:secure_url"]',
		'meta[property="og:image"]',
		'meta[name="twitter:image:src"]',
		'meta[name="twitter:image"]',
	]);
	const cover =
		resolveRelativeUrl(rawMetaCover, pageUrl) ??
		extractJsonLdCover(doc, pageUrl) ??
		extractBodyCover(doc, pageUrl);

	const favicon = extractFavicon(doc, pageUrl);
	const themeColor = normalizeThemeHex(getMetaContent(doc, ['meta[name="theme-color"]']));

	return { title, cover, favicon, themeColor };
}

function extensionForContentType(contentType: string): string | null {
	const clean = contentType.split(";")[0].trim().toLowerCase();
	switch (clean) {
		case "image/jpeg":
		case "image/jpg":
			return "jpg";
		case "image/png":
			return "png";
		case "image/webp":
			return "webp";
		case "image/gif":
			return "gif";
		case "image/avif":
			return "avif";
		case "image/x-icon":
		case "image/vnd.microsoft.icon":
			return "ico";
		default:
			// Intentionally reject image/svg+xml and unknown types for safety
			return null;
	}
}

function shortHash(input: string): string {
	let h1 = 0xdeadbeef ^ input.length;
	let h2 = 0x41c6ce57 ^ input.length;
	for (let i = 0; i < input.length; i += 1) {
		const ch = input.charCodeAt(i);
		h1 = Math.imul(h1 ^ ch, 2654435761);
		h2 = Math.imul(h2 ^ ch, 1597334677);
	}
	h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
	h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
	return (h2 >>> 0).toString(36).padStart(7, "0") + (h1 >>> 0).toString(36).padStart(7, "0");
}

async function ensureFolder(app: App, folderPath: string): Promise<void> {
	const normalized = normalizePath(folderPath);
	if (!normalized || normalized === ".") return;
	const parts = normalized.split("/").filter(Boolean);
	let current = "";
	for (const part of parts) {
		current = current ? `${current}/${part}` : part;
		const exists = await app.vault.adapter.exists(current);
		if (!exists) {
			await app.vault.adapter.mkdir(current);
		}
	}
}

async function downloadImageToVault(
	app: App,
	imageUrl: string,
	folder: string,
	prefix: "cover" | "icon" | "custom",
	maxBytes: number,
	timeoutMs: number
): Promise<string | undefined> {
	if (!isSafeHttpUrl(imageUrl)) return undefined;
	try {
		const response = await withTimeout(
			requestUrl({
				url: imageUrl,
				method: "GET",
				throw: false,
			}),
			timeoutMs
		);
		if (response.status < 200 || response.status >= 300) return undefined;

		const contentType =
			response.headers["content-type"] ??
			response.headers["Content-Type"] ??
			"";
		const ext = extensionForContentType(contentType);
		if (!ext) return undefined;

		const buffer = response.arrayBuffer;
		if (!buffer || buffer.byteLength === 0 || buffer.byteLength > maxBytes) {
			return undefined;
		}

		const normalizedFolder = normalizePath(folder.trim() || "_tidylinks-assets");
		await ensureFolder(app, normalizedFolder);

		const filePath = normalizePath(`${normalizedFolder}/${prefix}-${shortHash(imageUrl)}.${ext}`);
		const alreadyExists = await app.vault.adapter.exists(filePath);
		if (!alreadyExists) {
			await app.vault.adapter.writeBinary(filePath, buffer);
		}
		return filePath;
	} catch {
		return undefined;
	}
}

export async function fetchLinkMetadata(
	app: App,
	url: string,
	settings: TidyLinksSettings,
	options: { skipCover?: boolean } = {}
): Promise<FetchedMetadata> {
	if (!settings.fetchPreviews || !isSafeHttpUrl(url)) {
		return {};
	}

	const timeoutMs = Math.max(2, Math.min(15, settings.fetchTimeoutSeconds)) * 1000;

	let html = "";
	try {
		const response = await withTimeout(
			requestUrl({
				url,
				method: "GET",
				headers: {
					Accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.1",
				},
				throw: false,
			}),
			timeoutMs
		);

		if (response.status < 200 || response.status >= 300) {
			return {};
		}

		const contentType =
			response.headers["content-type"] ??
			response.headers["Content-Type"] ??
			"";
		if (contentType && !contentType.toLowerCase().includes("html") && !contentType.toLowerCase().includes("xml")) {
			return {};
		}

		html = response.text ?? "";
	} catch {
		return {};
	}

	if (!html) return {};

	const extracted = extractFromHtml(html, url);
	const result: FetchedMetadata = {};
	if (extracted.title) result.title = extracted.title;
	if (extracted.themeColor) result.themeColor = extracted.themeColor;

	if (settings.cacheImagesLocally) {
		const [cachedCover, cachedFavicon] = await Promise.all([
			!options.skipCover && extracted.cover
				? downloadImageToVault(app, extracted.cover, settings.assetFolder, "cover", MAX_COVER_BYTES, timeoutMs)
				: Promise.resolve(undefined),
			extracted.favicon
				? downloadImageToVault(app, extracted.favicon, settings.assetFolder, "icon", MAX_FAVICON_BYTES, timeoutMs)
				: Promise.resolve(undefined),
		]);
		if (cachedCover) result.cover = cachedCover;
		if (cachedFavicon) result.favicon = cachedFavicon;
	} else {
		if (!options.skipCover && extracted.cover) result.cover = extracted.cover;
		if (extracted.favicon) result.favicon = extracted.favicon;
	}

	return result;
}

function shortHashBytes(bytes: Uint8Array): string {
	let h1 = 0xdeadbeef ^ bytes.byteLength;
	let h2 = 0x41c6ce57 ^ bytes.byteLength;
	// Sample up to 64 KB evenly plus length so hashing large images stays instant
	const step = Math.max(1, Math.floor(bytes.byteLength / 65536));
	for (let i = 0; i < bytes.byteLength; i += step) {
		const b = bytes[i];
		h1 = Math.imul(h1 ^ b, 2654435761);
		h2 = Math.imul(h2 ^ b, 1597334677);
	}
	h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
	h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
	return (h2 >>> 0).toString(36).padStart(7, "0") + (h1 >>> 0).toString(36).padStart(7, "0");
}

function extensionFromFilename(filename: string | undefined): string | null {
	if (!filename) return null;
	const lower = filename.toLowerCase();
	if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "jpg";
	if (lower.endsWith(".png")) return "png";
	if (lower.endsWith(".webp")) return "webp";
	if (lower.endsWith(".gif")) return "gif";
	if (lower.endsWith(".avif")) return "avif";
	return null;
}

export type SaveImageError = "invalid-type" | "too-large" | "write-failed";

export async function saveImageBlobToVault(
	app: App,
	buffer: ArrayBuffer,
	contentType: string,
	folder: string,
	filename?: string
): Promise<{ path?: string; error?: SaveImageError }> {
	const ext = extensionForContentType(contentType) ?? extensionFromFilename(filename);
	if (!ext || ext === "ico") {
		return { error: "invalid-type" };
	}
	if (!buffer || buffer.byteLength === 0 || buffer.byteLength > MAX_CUSTOM_COVER_BYTES) {
		return { error: "too-large" };
	}
	try {
		const normalizedFolder = normalizePath(folder.trim() || "_tidylinks-assets");
		await ensureFolder(app, normalizedFolder);
		const hash = shortHashBytes(new Uint8Array(buffer));
		const filePath = normalizePath(`${normalizedFolder}/custom-${hash}.${ext}`);
		const alreadyExists = await app.vault.adapter.exists(filePath);
		if (!alreadyExists) {
			await app.vault.adapter.writeBinary(filePath, buffer);
		}
		return { path: filePath };
	} catch {
		return { error: "write-failed" };
	}
}

export async function importCoverFromUrl(
	app: App,
	imageUrl: string,
	settings: TidyLinksSettings
): Promise<string | undefined> {
	if (!isSafeHttpUrl(imageUrl)) return undefined;
	if (!settings.cacheImagesLocally) {
		return imageUrl;
	}
	const timeoutMs = Math.max(2, Math.min(15, settings.fetchTimeoutSeconds)) * 1000;
	return downloadImageToVault(app, imageUrl, settings.assetFolder, "custom", MAX_CUSTOM_COVER_BYTES, timeoutMs);
}

function collectFilesInFolder(folder: TFolder, out: TFile[]): void {
	for (const child of folder.children) {
		if (child instanceof TFile) {
			out.push(child);
		} else if (child instanceof TFolder) {
			collectFilesInFolder(child, out);
		}
	}
}

export async function cleanupUnusedAssets(
	app: App,
	assetFolder: string,
	extraReferencedPaths: Iterable<string> = []
): Promise<{ removed: number; scannedBoards: number }> {
	const normalizedFolder = normalizePath(assetFolder.trim() || "_tidylinks-assets");
	const abstract = app.vault.getAbstractFileByPath(normalizedFolder);
	if (!(abstract instanceof TFolder)) {
		return { removed: 0, scannedBoards: 0 };
	}

	const assetFiles: TFile[] = [];
	collectFilesInFolder(abstract, assetFiles);
	if (assetFiles.length === 0) {
		return { removed: 0, scannedBoards: 0 };
	}

	const referenced = new Set<string>();
	for (const p of extraReferencedPaths) {
		if (p && !isSafeHttpUrl(p)) {
			referenced.add(normalizePath(p));
		}
	}

	// Include any normal Obsidian links/embeds pointing to files in the asset folder
	const resolvedLinks = app.metadataCache.resolvedLinks;
	for (const targets of Object.values(resolvedLinks)) {
		for (const targetPath of Object.keys(targets)) {
			const norm = normalizePath(targetPath);
			if (norm === normalizedFolder || norm.startsWith(`${normalizedFolder}/`)) {
				referenced.add(norm);
			}
		}
	}

	// Also inspect any open TidyLinks views so unsaved in-memory edits are protected
	for (const leaf of app.workspace.getLeavesOfType(VIEW_TYPE_TIDYLINKS)) {
		const view = leaf.view as { getReferencedAssetPaths?: () => string[] };
		if (typeof view.getReferencedAssetPaths === "function") {
			for (const p of view.getReferencedAssetPaths()) {
				if (p && !isSafeHttpUrl(p)) referenced.add(normalizePath(p));
			}
		}
	}

	let scannedBoards = 0;
	const mdFiles = app.vault.getMarkdownFiles();
	for (const file of mdFiles) {
		const cache = app.metadataCache.getFileCache(file);
		if (cache !== null && cache.frontmatter?.tidylinks !== true) {
			continue;
		}
		try {
			const content = await app.vault.cachedRead(file);
			if (!hasTidyLinksFrontmatter(content)) continue;
			scannedBoards += 1;
			const board = parseBoard(content, "grid", "Links");
			for (const link of board.links) {
				if (link.cover && !isSafeHttpUrl(link.cover)) {
					referenced.add(normalizePath(link.cover));
				}
				if (link.favicon && !isSafeHttpUrl(link.favicon)) {
					referenced.add(normalizePath(link.favicon));
				}
			}
		} catch {
			// Skip unreadable file safely
		}
	}

	let removed = 0;
	for (const assetFile of assetFiles) {
		const norm = normalizePath(assetFile.path);
		if (!referenced.has(norm)) {
			try {
				await app.fileManager.trashFile(assetFile);
				removed += 1;
			} catch {
				// Ignore individual file trash errors
			}
		}
	}

	return { removed, scannedBoards };
}

export function resolveImageSrc(app: App, storedPath: string | undefined): string | undefined {
	if (!storedPath) return undefined;
	if (isSafeHttpUrl(storedPath)) return storedPath;
	try {
		return app.vault.adapter.getResourcePath(normalizePath(storedPath));
	} catch {
		return undefined;
	}
}

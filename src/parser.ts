import type { BoardData, BoardViewMode, LinkGroup, LinkItem, PersistedLinkMeta } from "./types";
import { colorFromDomain, getDefaultTitle, getDomain, isSafeHttpUrl, isValidHexColor } from "./url";

const EXTRA_MARKER = "<!-- tidylinks-extra -->";
const META_COMMENT_RE = /\s*<!--\s*tl:(\{[\s\S]*?\})\s*-->\s*$/;

let idCounter = 0;
export function createId(prefix: string): string {
	idCounter += 1;
	return `${prefix}-${Date.now().toString(36)}-${idCounter.toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

interface FrontmatterSplit {
	hasFrontmatter: boolean;
	rawLines: string[];
	body: string;
}

function splitFrontmatter(content: string): FrontmatterSplit {
	const match = content.match(/^---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/);
	if (!match) {
		return { hasFrontmatter: false, rawLines: [], body: content };
	}
	return {
		hasFrontmatter: true,
		rawLines: match[1].split(/\r?\n/),
		body: content.slice(match[0].length),
	};
}

export function hasTidyLinksFrontmatter(content: string): boolean {
	const { hasFrontmatter, rawLines } = splitFrontmatter(content);
	if (!hasFrontmatter) return false;
	return rawLines.some((line) => /^\s*tidylinks\s*:\s*true\s*(?:#.*)?$/i.test(line));
}

export function stripTidyLinksFrontmatter(content: string): string {
	const { hasFrontmatter, rawLines, body } = splitFrontmatter(content);
	if (!hasFrontmatter) return content;

	const kept = rawLines.filter(
		(line) =>
			!/^\s*tidylinks\s*:/i.test(line) &&
			!/^\s*view\s*:\s*(grid|list)\s*(?:#.*)?$/i.test(line)
	);

	// Also remove the hidden marker comment while keeping the extra prose itself
	const cleanBody = body.replace(new RegExp(`^${EXTRA_MARKER}[ \\t]*\\r?\\n?`, "m"), "").trimStart();

	const hasAnyMeaningful = kept.some((line) => line.trim().length > 0);
	if (!hasAnyMeaningful) {
		return cleanBody;
	}
	return `---\n${kept.join("\n")}\n---\n\n${cleanBody}`;
}

function escapeLinkTitle(title: string): string {
	return title
		.replace(/\r?\n/g, " ")
		.replace(/\\/g, "\\\\")
		.replace(/\[/g, "\\[")
		.replace(/\]/g, "\\]")
		.trim();
}

function unescapeLinkTitle(raw: string): string {
	return raw
		.replace(/\\\]/g, "]")
		.replace(/\\\[/g, "[")
		.replace(/\\\\/g, "\\")
		.trim();
}

function encodeMarkdownUrl(url: string): string {
	return url.replace(/\s/g, "%20").replace(/\(/g, "%28").replace(/\)/g, "%29");
}

/** Parses `[title](url)` with escaped brackets in title and balanced parentheses in url. */
function parseMarkdownLink(text: string): { title: string; url: string; rest: string } | null {
	if (!text.startsWith("[")) return null;

	let i = 1;
	while (i < text.length) {
		if (text[i] === "\\" && i + 1 < text.length) {
			i += 2;
			continue;
		}
		if (text[i] === "]") break;
		i += 1;
	}
	if (i >= text.length || text[i] !== "]") return null;

	const rawTitle = text.slice(1, i);
	if (text[i + 1] !== "(") return null;

	let j = i + 2;
	let depth = 0;
	while (j < text.length) {
		const ch = text[j];
		if (ch === "(") {
			depth += 1;
		} else if (ch === ")") {
			if (depth === 0) break;
			depth -= 1;
		}
		j += 1;
	}
	if (j >= text.length || text[j] !== ")") return null;

	const url = text.slice(i + 2, j).trim();
	const rest = text.slice(j + 1);
	return { title: unescapeLinkTitle(rawTitle), url, rest };
}

function parseMetaComment(raw: string): { cleaned: string; meta: PersistedLinkMeta } {
	const match = raw.match(META_COMMENT_RE);
	if (!match) return { cleaned: raw, meta: {} };
	const cleaned = raw.slice(0, match.index);
	try {
		const parsed = JSON.parse(match[1]) as Record<string, unknown>;
		const meta: PersistedLinkMeta = {};
		if (typeof parsed.pinned === "boolean" && parsed.pinned) meta.pinned = true;
		if (typeof parsed.cover === "string" && parsed.cover.trim()) meta.cover = parsed.cover.trim();
		if (typeof parsed.favicon === "string" && parsed.favicon.trim()) meta.favicon = parsed.favicon.trim();
		if (isValidHexColor(parsed.color)) meta.color = parsed.color;
		if (typeof parsed.noImage === "boolean" && parsed.noImage) meta.noImage = true;
		return { cleaned, meta };
	} catch {
		return { cleaned: raw, meta: {} };
	}
}

export function parseBoard(
	content: string,
	defaultView: BoardViewMode,
	defaultGroupName: string
): BoardData {
	const { rawLines, body } = splitFrontmatter(content);

	let view: BoardViewMode = defaultView;
	const frontmatterLines: string[] = [];

	for (const line of rawLines) {
		if (/^\s*tidylinks\s*:/i.test(line)) continue;
		const viewMatch = line.match(/^\s*view\s*:\s*(grid|list)\s*(?:#.*)?$/i);
		if (viewMatch) {
			view = viewMatch[1].toLowerCase() === "list" ? "list" : "grid";
			continue;
		}
		frontmatterLines.push(line);
	}

	let mainBody = body;
	const extraChunks: string[] = [];
	const markerIdx = body.indexOf(EXTRA_MARKER);
	if (markerIdx !== -1) {
		mainBody = body.slice(0, markerIdx);
		const after = body.slice(markerIdx + EXTRA_MARKER.length).trim();
		if (after) extraChunks.push(after);
	}

	const groups: LinkGroup[] = [];
	const links: LinkItem[] = [];
	const unmatched: string[] = [];

	let currentGroup: LinkGroup | null = null;
	let lastLink: LinkItem | null = null;

	const ensureGroup = (): LinkGroup => {
		if (!currentGroup) {
			currentGroup = { id: createId("g"), name: defaultGroupName };
			groups.push(currentGroup);
		}
		return currentGroup;
	};

	const lines = mainBody.split(/\r?\n/);

	for (const line of lines) {
		const trimmed = line.trim();

		if (!trimmed) {
			lastLink = null;
			continue;
		}

		// Group heading (## Group Name)
		const headingMatch = trimmed.match(/^##\s+(.+)$/);
		if (headingMatch && !trimmed.startsWith("###")) {
			const name = headingMatch[1].trim();
			if (name) {
				currentGroup = { id: createId("g"), name };
				groups.push(currentGroup);
				lastLink = null;
				continue;
			}
		}

		// Indented continuation note line for the previous link
		if (lastLink && /^(?: {2}|\t)\S?/.test(line) && !/^\s*[-*+]\s+/.test(line)) {
			const noteLine = line.replace(/^(?: {2}|\t)/, "").trimEnd();
			lastLink.note = lastLink.note ? `${lastLink.note}\n${noteLine}` : noteLine;
			continue;
		}

		// Try extracting a link item from `- [Title](url) <!-- tl:... -->` or `- https://...` or bare `https://...`
		const bulletMatch = line.match(/^\s*[-*+]\s+(.*)$/);
		const candidateRaw = bulletMatch ? bulletMatch[1].trim() : trimmed;
		const { cleaned, meta } = parseMetaComment(candidateRaw);
		const candidate = cleaned.trim();

		let parsedTitle = "";
		let parsedUrl = "";
		let trailing = "";

		const mdLink = parseMarkdownLink(candidate);
		if (mdLink && isSafeHttpUrl(mdLink.url)) {
			parsedTitle = mdLink.title;
			parsedUrl = mdLink.url;
			trailing = mdLink.rest.trim();
		} else if (/^https?:\/\/\S+$/i.test(candidate) && isSafeHttpUrl(candidate)) {
			parsedUrl = candidate;
			parsedTitle = getDefaultTitle(candidate);
		}

		if (parsedUrl) {
			const group = ensureGroup();
			const domain = getDomain(parsedUrl);
			const item: LinkItem = {
				id: createId("l"),
				url: parsedUrl,
				title: parsedTitle || getDefaultTitle(parsedUrl),
				note: "",
				groupId: group.id,
				pinned: Boolean(meta.pinned),
				cover: meta.cover,
				favicon: meta.favicon,
				color: meta.color ?? colorFromDomain(domain),
				noImage: Boolean(meta.noImage),
			};

			// Preserve short inline trailing text (e.g. "- [Docs](https://...) - great intro") as a note
			if (trailing) {
				const cleanTrailing = trailing.replace(/^[-–—:]\s*/, "").trim();
				if (cleanTrailing) item.note = cleanTrailing;
			}

			links.push(item);
			lastLink = item;
			continue;
		}

		// Any unrecognized line is preserved so converting an existing note never drops text
		unmatched.push(line);
		lastLink = null;
	}

	if (groups.length === 0) {
		groups.push({ id: createId("g"), name: defaultGroupName });
	}

	const unmatchedText = unmatched.join("\n").trim();
	if (unmatchedText) {
		extraChunks.unshift(unmatchedText);
	}

	return {
		frontmatterLines,
		view,
		groups,
		links,
		extraMarkdown: extraChunks.join("\n\n").trim(),
	};
}

export function serializeBoard(data: BoardData): string {
	const out: string[] = [];

	// Frontmatter (preserving user's existing properties)
	out.push("---");
	for (const line of data.frontmatterLines) {
		if (line.trim().length > 0 || data.frontmatterLines.length > 1) {
			out.push(line);
		}
	}
	out.push("tidylinks: true");
	out.push(`view: ${data.view}`);
	out.push("---");
	out.push("");

	for (let gi = 0; gi < data.groups.length; gi += 1) {
		const group = data.groups[gi];
		const safeGroupName = group.name.replace(/\r?\n/g, " ").trim() || "Links";
		out.push(`## ${safeGroupName}`);

		const items = data.links.filter((l) => l.groupId === group.id);
		for (const item of items) {
			const title = escapeLinkTitle(item.title || getDefaultTitle(item.url));
			const url = encodeMarkdownUrl(item.url);

			const meta: PersistedLinkMeta = {};
			const defaultColor = colorFromDomain(getDomain(item.url));
			if (item.pinned) meta.pinned = true;
			if (item.cover && !item.noImage) meta.cover = item.cover;
			if (item.favicon) meta.favicon = item.favicon;
			if (item.color && item.color.toLowerCase() !== defaultColor.toLowerCase()) meta.color = item.color;
			if (item.noImage) meta.noImage = true;

			const hasMeta = Object.keys(meta).length > 0;
			const suffix = hasMeta ? ` <!-- tl:${JSON.stringify(meta)} -->` : "";
			out.push(`- [${title}](${url})${suffix}`);

			if (item.note.trim()) {
				for (const noteLine of item.note.split(/\r?\n/)) {
					out.push(`  ${noteLine.trimEnd()}`);
				}
			}
		}

		if (gi < data.groups.length - 1 || data.extraMarkdown.trim().length > 0) {
			out.push("");
		}
	}

	if (data.extraMarkdown.trim().length > 0) {
		out.push(EXTRA_MARKER);
		out.push(data.extraMarkdown.trim());
	}

	return `${out.join("\n").replace(/\n+$/, "")}\n`;
}

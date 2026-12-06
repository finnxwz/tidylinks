const TRACKING_PARAMS = new Set([
	"fbclid",
	"gclid",
	"dclid",
	"gbraid",
	"wbraid",
	"igshid",
	"igsh",
	"si",
	"ref",
	"ref_",
	"mc_cid",
	"mc_eid",
	"msclkid",
	"yclid",
	"spm",
	"_hsenc",
	"_hsmi",
	"feature",
]);

const FALLBACK_PALETTE = [
	"#5c6bc0",
	"#3d7ea6",
	"#4f8a6b",
	"#b86b43",
	"#8c5ea8",
	"#a85a6f",
	"#6b7b8c",
	"#4e7d82",
];

export interface NormalizedUrl {
	url: string;
	stripped: boolean;
	valid: boolean;
}

export function isSafeHttpUrl(raw: string): boolean {
	try {
		const u = new URL(raw);
		return u.protocol === "http:" || u.protocol === "https:";
	} catch {
		return false;
	}
}

export function normalizeUrl(raw: string, stripTracking: boolean): NormalizedUrl {
	let candidate = raw.trim();
	if (!candidate) return { url: "", stripped: false, valid: false };

	// Strip surrounding angle brackets or trailing punctuation sometimes copied from prose
	if (candidate.startsWith("<") && candidate.endsWith(">")) {
		candidate = candidate.slice(1, -1).trim();
	}

	if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(candidate)) {
		// Only auto-prepend https:// when it resembles a domain (contains a dot and no spaces)
		if (/^[^\s/]+\.[^\s]+$/.test(candidate) && !candidate.startsWith(".")) {
			candidate = `https://${candidate}`;
		} else {
			return { url: raw.trim(), stripped: false, valid: false };
		}
	}

	try {
		const u = new URL(candidate);
		if (u.protocol !== "http:" && u.protocol !== "https:") {
			return { url: raw.trim(), stripped: false, valid: false };
		}

		let stripped = false;
		if (stripTracking) {
			for (const key of [...u.searchParams.keys()]) {
				const lower = key.toLowerCase();
				if (lower.startsWith("utm_") || TRACKING_PARAMS.has(lower)) {
					u.searchParams.delete(key);
					stripped = true;
				}
			}
		}

		return { url: u.toString(), stripped, valid: true };
	} catch {
		return { url: raw.trim(), stripped: false, valid: false };
	}
}

/** Extracts one or more candidate http(s) URLs from pasted text (supports newline-separated lists). */
export function extractUrlsFromText(text: string): string[] {
	const trimmed = text.trim();
	if (!trimmed) return [];
	const lines = trimmed
		.split(/\r?\n/)
		.map((l) => l.trim())
		.filter((l) => l.length > 0 && !l.startsWith("#"));

	const urls: string[] = [];
	for (const line of lines) {
		if (/^https?:\/\/\S+$/i.test(line)) {
			urls.push(line);
		} else {
			// If the pasted payload looks like normal prose rather than a URL list, abort paste capture
			return [];
		}
	}
	return urls;
}

export function getDomain(url: string): string {
	try {
		return new URL(url).hostname.replace(/^www\./i, "");
	} catch {
		return url;
	}
}

export function getDefaultTitle(url: string): string {
	const domain = getDomain(url);
	if (!domain) return url;
	return domain;
}

export function getGlyph(domain: string): string {
	const clean = domain.replace(/^www\./i, "").trim();
	const ch = clean.charAt(0);
	return ch ? ch.toUpperCase() : "L";
}

export function canonicalCompareKey(url: string): string {
	try {
		const u = new URL(url);
		const host = u.hostname.replace(/^www\./i, "").toLowerCase();
		const path = u.pathname.replace(/\/+$/, "");
		const params = new URLSearchParams(u.search);
		for (const key of [...params.keys()]) {
			const lower = key.toLowerCase();
			if (lower.startsWith("utm_") || TRACKING_PARAMS.has(lower)) {
				params.delete(key);
			}
		}
		const qs = params.toString();
		return `${host}${path}${qs ? `?${qs}` : ""}`;
	} catch {
		return url.trim().toLowerCase().replace(/\/+$/, "");
	}
}

export function colorFromDomain(domain: string): string {
	const key = domain.toLowerCase();
	let hash = 0;
	for (let i = 0; i < key.length; i++) {
		hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
	}
	return FALLBACK_PALETTE[hash % FALLBACK_PALETTE.length];
}

export function isValidHexColor(value: unknown): value is string {
	return typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value);
}

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
	DEFAULT_LANGUAGE,
	getLanguage,
	isLanguageCode,
	LANGUAGE_LABELS,
	setLanguage,
	t,
} from "./i18n";
import {
	hasTidyLinksFrontmatter,
	parseBoard,
	serializeBoard,
	stripTidyLinksFrontmatter,
} from "./parser";
import {
	canonicalCompareKey,
	extractUrlsFromText,
	getDomain,
	isSafeHttpUrl,
	normalizeUrl,
} from "./url";

describe("url helpers", () => {
	it("normalizes and strips tracking parameters", () => {
		const res = normalizeUrl("https://www.amazon.de/dp/B09?utm_source=share&ref_=cm_sw&tag=keep", true);
		assert.equal(res.valid, true);
		assert.equal(res.stripped, true);
		assert.equal(res.url, "https://www.amazon.de/dp/B09?tag=keep");
	});

	it("auto-prepends https for bare domains and rejects unsafe schemes", () => {
		assert.equal(normalizeUrl("kyoto.travel", true).url, "https://kyoto.travel/");
		assert.equal(normalizeUrl("javascript:alert(1)", true).valid, false);
		assert.equal(normalizeUrl("not a url", true).valid, false);
		assert.equal(isSafeHttpUrl("data:text/html,hi"), false);
	});

	it("canonicalCompareKey ignores www, trailing slash, and utm params", () => {
		const a = canonicalCompareKey("https://www.Example.com/guide/?utm_medium=email");
		const b = canonicalCompareKey("https://example.com/guide");
		assert.equal(a, b);
	});

	it("extractUrlsFromText accepts newline-separated URLs and rejects prose", () => {
		assert.deepEqual(
			extractUrlsFromText("https://a.com\nhttps://b.com/x\n"),
			["https://a.com", "https://b.com/x"]
		);
		assert.deepEqual(extractUrlsFromText("Check out https://a.com today"), []);
	});

	it("getDomain strips www", () => {
		assert.equal(getDomain("https://www.kyoto.travel/en"), "kyoto.travel");
	});
});

describe("board parser & serializer", () => {
	it("round-trips frontmatter, groups, pinned links, notes, brackets, and parens in URLs", () => {
		const input = [
			"---",
			"tags: [travel, japan]",
			"tidylinks: true",
			"view: list",
			"---",
			"",
			"## Places",
			'- [Kyoto \\[Guide\\]](https://en.wikipedia.org/wiki/Kyoto_%28city%29) <!-- tl:{"pinned":true,"cover":"_tidylinks-assets/a.jpg"} -->',
			"  Go before 7am.",
			"  Bring cash.",
			"",
			"## Empty group",
			"",
		].join("\n");

		assert.equal(hasTidyLinksFrontmatter(input), true);
		const parsed = parseBoard(input, "grid", "Links");
		assert.equal(parsed.view, "list");
		assert.deepEqual(parsed.frontmatterLines, ["tags: [travel, japan]"]);
		assert.equal(parsed.groups.length, 2);
		assert.equal(parsed.groups[1].name, "Empty group");
		assert.equal(parsed.links.length, 1);
		assert.equal(parsed.links[0].title, "Kyoto [Guide]");
		assert.equal(parsed.links[0].pinned, true);
		assert.equal(parsed.links[0].cover, "_tidylinks-assets/a.jpg");
		assert.equal(parsed.links[0].note, "Go before 7am.\nBring cash.");

		const out = serializeBoard(parsed);
		assert.equal(out, input);
	});

	it("converts a regular Markdown note without losing unmatched prose", () => {
		const raw = [
			"---",
			"created: 2026-12-17",
			"---",
			"",
			"Some intro paragraph that should stay safe.",
			"",
			"- [Docs](https://obsidian.md) — official site",
			"https://en.wikipedia.org/wiki/Kyoto_(city)",
		].join("\n");

		const parsed = parseBoard(raw, "grid", "Links");
		assert.equal(parsed.links.length, 2);
		assert.equal(parsed.links[0].note, "official site");
		assert.equal(parsed.links[1].url, "https://en.wikipedia.org/wiki/Kyoto_(city)");
		assert.equal(parsed.extraMarkdown, "Some intro paragraph that should stay safe.");

		const serialized = serializeBoard(parsed);
		assert.ok(serialized.includes("<!-- tidylinks-extra -->"));

		const reverted = stripTidyLinksFrontmatter(serialized);
		assert.equal(hasTidyLinksFrontmatter(reverted), false);
		assert.ok(reverted.includes("created: 2026-12-17"));
		assert.ok(reverted.includes("Some intro paragraph that should stay safe."));
		assert.ok(!reverted.includes("<!-- tidylinks-extra -->"));
	});

	it("ignores unsafe javascript: links and malformed metadata comments", () => {
		const raw = [
			"---",
			"tidylinks: true",
			"---",
			"- [Bad](javascript:alert(1))",
			"- [Good](https://example.com) <!-- tl:{broken -->",
		].join("\n");

		const parsed = parseBoard(raw, "grid", "Links");
		assert.equal(parsed.links.length, 1);
		assert.equal(parsed.links[0].url, "https://example.com");
	});
});

describe("i18n", () => {
	it("defaults to English and supports EN, DE, ES, and FR", () => {
		assert.equal(DEFAULT_LANGUAGE, "en");
		assert.deepEqual(Object.keys(LANGUAGE_LABELS).sort(), ["de", "en", "es", "fr"]);
		assert.equal(getLanguage(), "en");
		assert.equal(t().settingsLanguageName, "Language");

		setLanguage("de");
		assert.equal(t().settingsLanguageName, "Sprache");
		setLanguage("es");
		assert.equal(t().settingsLanguageName, "Idioma");
		setLanguage("fr");
		assert.equal(t().settingsLanguageName, "Langue");

		assert.equal(isLanguageCode("fr"), true);
		assert.equal(isLanguageCode("jp"), false);

		setLanguage("en");
	});
});

# TidyLinks

Turn any Obsidian note into a clean, visual bookmark board — one file, no folder full of individual link notes, and still readable as plain Markdown.

Works on **desktop and mobile**.

## Features

- **One note = one board:** Right-click any Markdown note and choose **Convert into a TidyLinks board** (existing `##` headings and links are imported automatically), or create a new board directly from the command palette or folder menu.
- **Plain Markdown storage:** Boards stay normal `.md` files with `tidylinks: true` in frontmatter, `##` group headings, and standard `- [Title](url)` links. If you ever disable the plugin, your links remain intact and searchable.
- **Quick adding:** Paste one or multiple URLs (`Ctrl/Cmd+V`), drag a link from your browser onto the board, or click **+ Link**. Cards appear right away with a loading skeleton while metadata loads.
- **Automatic previews with smart fallbacks:** Fetches page title, preview image (`og:image`, `twitter:image`, JSON-LD, or main content image), favicon, and brand `theme-color` directly from the added URL. If a site blocks previews or has no image, TidyLinks displays a calm tinted domain card instead of a broken image.
- **Custom preview images:** Choose a local image file, paste an image from your clipboard, or apply a direct image URL for any link card.
- **Bulk load missing previews:** Load missing covers and favicons for all links on a board from the board menu or command palette (throttled to 3 concurrent requests).
- **Local image caching & cleanup:** Optionally saves downloaded covers and favicons into a dedicated folder (hidden from the file explorer by default, still synced across devices) and includes a **Clean up unused images** button in settings that safely moves unreferenced assets to the system trash.
- **Cards and compact list views:** Switch between a responsive 1–3 column card grid and a compact Apple Notes–style list view.
- **Stay organized on desktop & mobile:** Collapsible groups, filter pills, instant search (title, URL, note), pinned links at the top, drag-and-drop sorting on both desktop and mobile (long-press and drag), context-menu move controls, inline note renaming, and optional undo right after deleting a link.
- **Tracking parameter cleanup & duplicate check:** Optionally strips `utm_*`, `fbclid`, `gclid`, `si`, `igshid`, and similar parameters on paste, and warns when a URL is already on the board.
- **4 languages:** Choose between English (default), German, Spanish, and French in settings.

## Network & privacy

- When **Fetch link previews automatically** is enabled, TidyLinks requests **only** the webpage you add (and its referenced preview image / favicon) using Obsidian's built-in `requestUrl`.
- No third-party preview or favicon services, no telemetry, no analytics, and no AI calls are used.
- Turn off **Fetch link previews automatically** in settings to run 100% offline.

## Installation (manual / development)

```bash
npm install
npm run build
```

Copy `main.js`, `manifest.json`, and `styles.css` into `<your-vault>/.obsidian/plugins/tidylinks/`, then reload plugins and enable **TidyLinks** in Obsidian settings.

## Scripts

- `npm run dev` — watch and rebuild `main.js` during development
- `npm run build` — type-check with TypeScript and build minified production `main.js`
- `npm test` — run parser, URL, and i18n unit tests

<!-- ![TidyLinks Banner](https://raw.githubusercontent.com/finnxwz/tidylinks/main/tidylinks-banner.png) -->

**Turn any note into a clean, visual bookmark manager with automatic previews, groups, and drag-and-drop.**

TidyLinks gives you a calm, visual bookmark board inside your Obsidian vault — one note per board, no folder full of individual link files, and still readable as plain Markdown.

<!-- ![TidyLinks Demo](https://raw.githubusercontent.com/finnxwz/tidylinks/main/tidylinks-demo.gif) -->

## 🖱️ How to use

- After installing and activating TidyLinks, right-click any Markdown note and select **“Convert into a TidyLinks board”** (existing `##` headings and links are imported automatically, and any extra text is kept safely at the bottom of the file). You can also create a new board from a folder’s right-click menu or the command palette.
- Add links by clicking **+ Link**, pasting one or multiple URLs anywhere on the board (`Ctrl/Cmd+V`), or dragging links directly from your browser. Titles, preview images, and favicons load automatically.
- Switch between **Cards** and **List** views, filter by group or pinned links, collapse groups, and search instantly by title, site, or note.
- Reorder links or move them between groups by dragging them. On touch devices, press and hold before dragging; you can also move links anytime from the card menu.
- Set a custom preview image for any link (from your device, clipboard, or a direct image URL), load missing previews for an entire board via the `⋯` menu, or switch to plain Markdown anytime using the header icon.

## 💡 Additional info

I’ve added some settings to the plugin menu that let you personalize your TidyLinks experience:
- **Language:** choose between English, German, Spanish and French. Your own notes, group names and link titles are not translated.
- **Default view:** choose whether newly created boards open in **Cards** or **List** view.
- **Fetch link previews automatically:** requests only the webpage you add directly (plus its preview image and favicon) with no third-party services or tracking. Turn it off anytime to stay completely offline.
- **Save preview images locally & Asset folder:** stores downloaded and custom preview images inside your vault so they work offline and do not break when websites change image URLs. TidyLinks hides the asset folder in the file explorer by default while keeping its contents safely stored and synchronized across devices.
- **Clean up unused images:** scans all TidyLinks boards in your vault and moves unreferenced images from the asset folder to Obsidian’s configured trash.
- **Preview timeout & Strip tracking parameters:** adjust how long TidyLinks waits before falling back to a calm domain card, and automatically remove tracking parameters like `utm_*`, `fbclid`, `gclid` and `si` when adding URLs.
- Boards stay regular `.md` files with standard Markdown links — if you ever disable TidyLinks, your links remain intact and searchable.

## 💻 You might also like some other plugins I've made:

- **[Notemoji](obsidian://show-plugin?id=notemoji)** - Assign emoji icons to notes and folders in the file explorer to make your vault feel a little cozier.
- **[TidyTasks](obsidian://show-plugin?id=tidytasks)** - Automatically move completed tasks to the bottom of each Markdown task list, keeping subtasks attached and surrounding text in place.
- **[Cloudboard](obsidian://show-plugin?id=cloudboard)** - Create Pinterest-style image boards with both local and online images, without requiring the use of Obsidian Canvas.
- **[Mediahide](obsidian://show-plugin?id=mediahide)** - Automatically hide photos and other media in the file explorer, toggleable anytime.

Thank you for using my plugins and supporting my work! My plugins are designed to work across Windows, macOS, Android, and iOS.


## ⚠️ Feedback and support

Want to report a bug, suggest a new feature, or share any feedback? You can use either:
- This repository's **[GitHub Issues](https://github.com/finnxwz/tidylinks/issues)** tab
- The **[Support & Feedback Form](https://docs.google.com/forms/d/e/1FAIpQLSemDE-xt2X0N9riv2crN1FZNBXYUUaJsSk5GsM4JEE-D1PcfA/viewform)** *(no GitHub account needed)*

For bug reports, please include your Obsidian version, device/platform and a small example of what you expected to happen. Please remove any private note content before sharing examples.

Thanks for using my plugins and supporting my work! - Finn

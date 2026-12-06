export type LanguageCode = "en" | "de" | "es" | "fr";

export const DEFAULT_LANGUAGE: LanguageCode = "en";

export const LANGUAGE_LABELS: Record<LanguageCode, string> = {
	en: "English",
	de: "Deutsch",
	es: "Español",
	fr: "Français",
};

export interface Strings {
	defaultGroup: string;
	newBoardName: string;
	// Commands & menus
	cmdCreateBoard: string;
	cmdConvertToBoard: string;
	cmdConvertToMarkdown: string;
	cmdOpenAsMarkdown: string;
	cmdOpenAsBoard: string;
	cmdAddLink: string;
	cmdLoadMissingPreviews: string;
	menuConvertToBoard: string;
	menuCreateBoardInFolder: string;
	// Header & toolbar
	addLink: string;
	moreOptions: string;
	newGroup: string;
	renameGroup: string;
	deleteGroup: string;
	loadMissingPreviews: string;
	stripTracking: string;
	on: string;
	off: string;
	collapseGroups: string;
	expandGroups: string;
	openAsMarkdown: string;
	convertToMarkdown: string;
	searchPlaceholder: string;
	viewCards: string;
	viewList: string;
	viewChooseAria: string;
	filterAll: string;
	filterPinned: string;
	// Counts & states
	emptyBoardMeta: string;
	boardMeta: (links: number, groups: number) => string;
	emptyGroupHint: string;
	emptyTitle: string;
	emptySubtitle: string;
	emptyAddFirst: string;
	noMatches: (query: string) => string;
	resetSearch: string;
	pasteHint: string;
	// Card actions
	pin: string;
	unpin: string;
	edit: string;
	setCustomImage: string;
	remove: string;
	openLink: string;
	copyUrl: string;
	moveUp: string;
	moveDown: string;
	moveToGroup: string;
	refreshPreview: string;
	// Modals
	modalAddTitle: string;
	modalEditTitle: string;
	labelUrl: string;
	labelTitle: string;
	labelTitleOptional: string;
	placeholderTitle: string;
	labelNote: string;
	labelNoteOptional: string;
	placeholderNote: string;
	labelCoverImage: string;
	coverChooseFile: string;
	coverPaste: string;
	coverRemove: string;
	coverUrlPlaceholder: string;
	coverApplyUrl: string;
	coverLoading: string;
	coverNoneHint: string;
	coverInvalidImage: string;
	coverTooLarge: string;
	coverClipboardEmpty: string;
	coverClipboardUnsupported: string;
	coverUrlInvalid: string;
	coverUrlFailed: string;
	labelGroup: string;
	labelNoImage: string;
	labelPinned: string;
	btnCancel: string;
	btnSave: string;
	btnAdd: string;
	btnCreate: string;
	btnDelete: string;
	btnUndo: string;
	dupWarning: (title: string) => string;
	modalNewGroupTitle: string;
	modalRenameGroupTitle: string;
	placeholderGroupName: string;
	confirmDeleteGroupTitle: string;
	confirmDeleteGroupBody: (name: string, count: number, fallback: string) => string;
	// Notices
	noticeInvalidUrl: string;
	noticeTrackingStripped: string;
	noticeLinkAdded: string;
	noticeLinkAddedNoPreview: string;
	noticeLinksAdded: (count: number) => string;
	noticeDuplicate: (title: string) => string;
	noticeSaved: string;
	noticePinned: string;
	noticeUnpinned: string;
	noticeRemoved: string;
	noticeRestored: string;
	noticeCopiedUrl: string;
	noticeGroupCreated: (name: string) => string;
	noticeGroupRenamed: (name: string) => string;
	noticeGroupDeleted: (name: string) => string;
	noticeLastGroupCannotDelete: string;
	noticeTrackingOn: string;
	noticeTrackingOff: string;
	noticePreviewUpdated: string;
	noticePreviewFailed: string;
	noticeBulkFetching: (count: number) => string;
	noticeBulkAlreadyComplete: string;
	noticeBulkDone: (updated: number, total: number) => string;
	noticeBulkNoneLoaded: string;
	noticeBulkOffline: string;
	noticeBulkInProgress: string;
	noticeConverted: string;
	noticeConvertedWithExtra: string;
	noticeConvertedBack: string;
	noticeAlreadyBoard: string;
	noticeNotABoard: string;
	noticeRenameFailed: string;
	noticeTitleEmpty: string;
	noticeTooManyUrls: (limit: number) => string;
	noticeCleanupNone: string;
	noticeCleanupDone: (count: number) => string;
	// Settings
	settingsLanguageName: string;
	settingsLanguageDesc: string;
	settingsAppearanceHeading: string;
	settingsDefaultViewName: string;
	settingsDefaultViewDesc: string;
	settingsPreviewsHeading: string;
	settingsFetchPreviewsName: string;
	settingsFetchPreviewsDesc: string;
	settingsCacheImagesName: string;
	settingsCacheImagesDesc: string;
	settingsAssetFolderName: string;
	settingsAssetFolderDesc: string;
	settingsHideAssetFolderName: string;
	settingsHideAssetFolderDesc: string;
	settingsCleanupAssetsName: string;
	settingsCleanupAssetsDesc: string;
	settingsCleanupAssetsBtn: string;
	settingsCleanupAssetsRunning: string;
	settingsTimeoutName: string;
	settingsTimeoutDesc: string;
	settingsBehaviorHeading: string;
	settingsStripTrackingName: string;
	settingsStripTrackingDesc: string;
}

const EN: Strings = {
	defaultGroup: "Links",
	newBoardName: "New link board",
	cmdCreateBoard: "Create new board",
	cmdConvertToBoard: "Convert current note into a board",
	cmdConvertToMarkdown: "Convert board back to Markdown",
	cmdOpenAsMarkdown: "Open current board as Markdown",
	cmdOpenAsBoard: "Open current note as board",
	cmdAddLink: "Add link to current board",
	cmdLoadMissingPreviews: "Load missing previews on current board",
	menuConvertToBoard: "Convert into a TidyLinks board",
	menuCreateBoardInFolder: "New TidyLinks board",
	addLink: "Link",
	moreOptions: "More options",
	newGroup: "New group",
	renameGroup: "Rename group",
	deleteGroup: "Delete group",
	loadMissingPreviews: "Load missing previews",
	stripTracking: "Strip tracking",
	on: "On",
	off: "Off",
	collapseGroups: "Collapse groups",
	expandGroups: "Expand groups",
	openAsMarkdown: "Open as Markdown",
	convertToMarkdown: "Convert back to Markdown",
	searchPlaceholder: "Search by title, site, or note…",
	viewCards: "Cards",
	viewList: "List",
	viewChooseAria: "Choose view",
	filterAll: "All",
	filterPinned: "Pinned",
	emptyBoardMeta: "Empty board",
	boardMeta: (links, groups) =>
		`${links} ${links === 1 ? "link" : "links"} in ${groups} ${groups === 1 ? "group" : "groups"}`,
	emptyGroupHint: "No links in this group yet — drag one here or add a link.",
	emptyTitle: "No links saved yet",
	emptySubtitle: "Paste a URL with Ctrl/Cmd+V or click the button. Title and preview image load automatically.",
	emptyAddFirst: "Add first link",
	noMatches: (query) => `No matches for "${query}"`,
	resetSearch: "Reset search",
	pasteHint: "Tip: paste a URL anywhere on the board, or drag cards to reorder.",
	pin: "Pin",
	unpin: "Unpin",
	edit: "Edit",
	setCustomImage: "Custom preview image",
	remove: "Remove",
	openLink: "Open link",
	copyUrl: "Copy URL",
	moveUp: "Move up",
	moveDown: "Move down",
	moveToGroup: "Move to group",
	refreshPreview: "Refresh preview",
	modalAddTitle: "Add link",
	modalEditTitle: "Edit link",
	labelUrl: "URL",
	labelTitle: "Title",
	labelTitleOptional: "(fetched automatically if empty)",
	placeholderTitle: "Optional custom title",
	labelNote: "Short note",
	labelNoteOptional: "(optional)",
	placeholderNote: "e.g. Book two weeks in advance",
	labelCoverImage: "Preview image",
	coverChooseFile: "Choose image",
	coverPaste: "Paste image",
	coverRemove: "Remove",
	coverUrlPlaceholder: "Or paste an image URL (https://…)",
	coverApplyUrl: "Apply",
	coverLoading: "Saving image…",
	coverNoneHint: "Optional: choose a file, paste from clipboard (Ctrl/Cmd+V), or enter an image URL.",
	coverInvalidImage: "Unsupported image format. Please use JPG, PNG, WebP, GIF, or AVIF.",
	coverTooLarge: "Image is too large (max. 5 MB).",
	coverClipboardEmpty: "No image found in clipboard.",
	coverClipboardUnsupported: "Paste an image directly with Ctrl/Cmd+V.",
	coverUrlInvalid: "Please enter a valid http(s) image URL.",
	coverUrlFailed: "Could not load image from this URL.",
	labelGroup: "Group",
	labelNoImage: "Without preview image",
	labelPinned: "Pinned to top",
	btnCancel: "Cancel",
	btnSave: "Save",
	btnAdd: "Add",
	btnCreate: "Create",
	btnDelete: "Delete",
	btnUndo: "Undo",
	dupWarning: (title) => `Note: "${title}" is already on this board.`,
	modalNewGroupTitle: "New group",
	modalRenameGroupTitle: "Rename group",
	placeholderGroupName: "e.g. Reading or travel",
	confirmDeleteGroupTitle: "Delete group?",
	confirmDeleteGroupBody: (name, count, fallback) =>
		count > 0
			? `Delete "${name}"? Its ${count} ${count === 1 ? "link" : "links"} will move to "${fallback}".`
			: `Delete the empty group "${name}"?`,
	noticeInvalidUrl: "Please enter a valid http(s) URL.",
	noticeTrackingStripped: "Tracking parameters removed.",
	noticeLinkAdded: "Link added.",
	noticeLinkAddedNoPreview: "Link saved without preview image.",
	noticeLinksAdded: (count) => `${count} links added.`,
	noticeDuplicate: (title) => `"${title}" is already on this board.`,
	noticeSaved: "Changes saved.",
	noticePinned: "Pinned to top.",
	noticeUnpinned: "Unpinned.",
	noticeRemoved: "Link removed.",
	noticeRestored: "Link restored.",
	noticeCopiedUrl: "URL copied.",
	noticeGroupCreated: (name) => `Group "${name}" created.`,
	noticeGroupRenamed: (name) => `Group renamed to "${name}".`,
	noticeGroupDeleted: (name) => `Group "${name}" deleted.`,
	noticeLastGroupCannotDelete: "A board needs at least one group.",
	noticeTrackingOn: "Tracking parameters will be removed.",
	noticeTrackingOff: "Tracking parameters will be kept.",
	noticePreviewUpdated: "Preview updated.",
	noticePreviewFailed: "Could not load a preview for this page.",
	noticeBulkFetching: (count) => `Loading previews for ${count} ${count === 1 ? "link" : "links"}…`,
	noticeBulkAlreadyComplete: "All links already have previews.",
	noticeBulkDone: (updated, total) => `Updated previews for ${updated} of ${total} links.`,
	noticeBulkNoneLoaded: "No new previews could be loaded.",
	noticeBulkOffline: "Preview fetching is turned off in settings.",
	noticeBulkInProgress: "Previews are already being loaded.",
	noticeConverted: "Note converted into a TidyLinks board.",
	noticeConvertedWithExtra: "Converted. Extra text was kept at the bottom of the Markdown file.",
	noticeConvertedBack: "Board converted back to Markdown.",
	noticeAlreadyBoard: "This note is already a TidyLinks board.",
	noticeNotABoard: "This note is not a TidyLinks board.",
	noticeRenameFailed: "Could not rename the note.",
	noticeTitleEmpty: "Note title cannot be empty.",
	noticeTooManyUrls: (limit) => `Only the first ${limit} URLs were added at once.`,
	noticeCleanupNone: "No unused images found.",
	noticeCleanupDone: (count) =>
		`Moved ${count} unused ${count === 1 ? "image" : "images"} to trash.`,
	settingsLanguageName: "Language",
	settingsLanguageDesc: "Choose the language of the plugin interface. Your notes and links are not translated.",
	settingsAppearanceHeading: "Appearance",
	settingsDefaultViewName: "Default view",
	settingsDefaultViewDesc: "Layout used for newly created boards.",
	settingsPreviewsHeading: "Previews & privacy",
	settingsFetchPreviewsName: "Fetch link previews automatically",
	settingsFetchPreviewsDesc:
		"Requests only the webpage you add directly (plus its cover image and favicon). No third-party preview services are used. Turn off to stay offline.",
	settingsCacheImagesName: "Save preview images locally",
	settingsCacheImagesDesc:
		"Stores downloaded covers and favicons inside your vault so they work offline and do not break when websites expire image URLs.",
	settingsAssetFolderName: "Asset folder",
	settingsAssetFolderDesc: "Vault folder where cached and custom preview images are stored.",
	settingsHideAssetFolderName: "Hide asset folder in file explorer",
	settingsHideAssetFolderDesc: "Keeps the file explorer tidy while allowing cached images to sync normally.",
	settingsCleanupAssetsName: "Clean up unused images",
	settingsCleanupAssetsDesc:
		"Scans all TidyLinks boards in your vault and moves unreferenced images in the asset folder to the system trash.",
	settingsCleanupAssetsBtn: "Clean up",
	settingsCleanupAssetsRunning: "Scanning…",
	settingsTimeoutName: "Preview timeout",
	settingsTimeoutDesc: "Seconds to wait before falling back to a domain card.",
	settingsBehaviorHeading: "Behavior",
	settingsStripTrackingName: "Strip tracking parameters",
	settingsStripTrackingDesc: "Automatically removes parameters such as utm_source, fbclid, gclid, and si when adding URLs.",
};

const DE: Strings = {
	defaultGroup: "Links",
	newBoardName: "Neues Linkboard",
	cmdCreateBoard: "Neues Board erstellen",
	cmdConvertToBoard: "Aktuelle Notiz in ein Board umwandeln",
	cmdConvertToMarkdown: "Board zurück in Markdown umwandeln",
	cmdOpenAsMarkdown: "Aktuelles Board als Markdown öffnen",
	cmdOpenAsBoard: "Aktuelle Notiz als Board öffnen",
	cmdAddLink: "Link zum aktuellen Board hinzufügen",
	cmdLoadMissingPreviews: "Fehlende Vorschauen auf diesem Board laden",
	menuConvertToBoard: "In ein TidyLinks-Board umwandeln",
	menuCreateBoardInFolder: "Neues TidyLinks-Board",
	addLink: "Link",
	moreOptions: "Weitere Optionen",
	newGroup: "Neue Gruppe",
	renameGroup: "Gruppe umbenennen",
	deleteGroup: "Gruppe löschen",
	loadMissingPreviews: "Fehlende Vorschauen laden",
	stripTracking: "Tracking entfernen",
	on: "An",
	off: "Aus",
	collapseGroups: "Gruppen zuklappen",
	expandGroups: "Gruppen aufklappen",
	openAsMarkdown: "Als Markdown öffnen",
	convertToMarkdown: "Zurück in Markdown",
	searchPlaceholder: "Suchen nach Titel, Seite oder Notiz…",
	viewCards: "Karten",
	viewList: "Liste",
	viewChooseAria: "Ansicht wählen",
	filterAll: "Alle",
	filterPinned: "Angepinnt",
	emptyBoardMeta: "Leeres Board",
	boardMeta: (links, groups) =>
		`${links} ${links === 1 ? "Link" : "Links"} in ${groups} ${groups === 1 ? "Gruppe" : "Gruppen"}`,
	emptyGroupHint: "Noch keine Links in dieser Gruppe – einfach hierher ziehen.",
	emptyTitle: "Noch keine Links gespeichert",
	emptySubtitle: "Füge eine URL per Strg/Cmd+V ein oder klicke auf den Button. Titel und Vorschaubild werden automatisch geladen.",
	emptyAddFirst: "Ersten Link hinzufügen",
	noMatches: (query) => `Keine Treffer für „${query}“`,
	resetSearch: "Suche zurücksetzen",
	pasteHint: "Tipp: Kopierte URL einfach einfügen oder Karten zum Sortieren ziehen.",
	pin: "Anpinnen",
	unpin: "Lösen",
	edit: "Bearbeiten",
	setCustomImage: "Eigenes Vorschaubild",
	remove: "Entfernen",
	openLink: "Link öffnen",
	copyUrl: "URL kopieren",
	moveUp: "Nach oben",
	moveDown: "Nach unten",
	moveToGroup: "In Gruppe verschieben",
	refreshPreview: "Vorschau neu laden",
	modalAddTitle: "Link hinzufügen",
	modalEditTitle: "Link bearbeiten",
	labelUrl: "URL",
	labelTitle: "Titel",
	labelTitleOptional: "(wird sonst geladen)",
	placeholderTitle: "Optional eigener Name",
	labelNote: "Kurze Notiz",
	labelNoteOptional: "(optional)",
	placeholderNote: "z. B. Früh morgens hingehen oder Preis merken",
	labelCoverImage: "Vorschaubild",
	coverChooseFile: "Bild wählen",
	coverPaste: "Aus Zwischenablage",
	coverRemove: "Entfernen",
	coverUrlPlaceholder: "Oder Bild-URL einfügen (https://…)",
	coverApplyUrl: "Übernehmen",
	coverLoading: "Bild wird gespeichert…",
	coverNoneHint: "Optional: Bilddatei wählen, per Strg/Cmd+V einfügen oder eine Bild-URL angeben.",
	coverInvalidImage: "Format nicht unterstützt. Bitte JPG, PNG, WebP, GIF oder AVIF verwenden.",
	coverTooLarge: "Das Bild ist zu groß (max. 5 MB).",
	coverClipboardEmpty: "Kein Bild in der Zwischenablage gefunden.",
	coverClipboardUnsupported: "Füge das Bild einfach direkt mit Strg/Cmd+V ein.",
	coverUrlInvalid: "Bitte eine gültige http(s)-Bild-URL eingeben.",
	coverUrlFailed: "Das Bild konnte unter dieser URL nicht geladen werden.",
	labelGroup: "Gruppe",
	labelNoImage: "Ohne Vorschaubild",
	labelPinned: "Oben anpinnen",
	btnCancel: "Abbrechen",
	btnSave: "Speichern",
	btnAdd: "Hinzufügen",
	btnCreate: "Anlegen",
	btnDelete: "Löschen",
	btnUndo: "Rückgängig",
	dupWarning: (title) => `Hinweis: „${title}“ ist bereits auf diesem Board.`,
	modalNewGroupTitle: "Neue Gruppe",
	modalRenameGroupTitle: "Gruppe umbenennen",
	placeholderGroupName: "z. B. Shopping oder Transport",
	confirmDeleteGroupTitle: "Gruppe löschen?",
	confirmDeleteGroupBody: (name, count, fallback) =>
		count > 0
			? `„${name}“ löschen? Die ${count} ${count === 1 ? "Link" : "Links"} werden nach „${fallback}“ verschoben.`
			: `Die leere Gruppe „${name}“ löschen?`,
	noticeInvalidUrl: "Bitte eine gültige http(s)-URL eingeben.",
	noticeTrackingStripped: "Tracking-Parameter entfernt.",
	noticeLinkAdded: "Link hinzugefügt.",
	noticeLinkAddedNoPreview: "Link ohne Vorschaubild gespeichert.",
	noticeLinksAdded: (count) => `${count} Links hinzugefügt.`,
	noticeDuplicate: (title) => `„${title}“ ist schon auf diesem Board.`,
	noticeSaved: "Änderungen gespeichert.",
	noticePinned: "Oben angepinnt.",
	noticeUnpinned: "Nicht mehr angepinnt.",
	noticeRemoved: "Link entfernt.",
	noticeRestored: "Link wiederhergestellt.",
	noticeCopiedUrl: "URL kopiert.",
	noticeGroupCreated: (name) => `Gruppe „${name}“ angelegt.`,
	noticeGroupRenamed: (name) => `Gruppe in „${name}“ umbenannt.`,
	noticeGroupDeleted: (name) => `Gruppe „${name}“ gelöscht.`,
	noticeLastGroupCannotDelete: "Ein Board braucht mindestens eine Gruppe.",
	noticeTrackingOn: "Tracking-Parameter werden entfernt.",
	noticeTrackingOff: "Tracking-Parameter bleiben erhalten.",
	noticePreviewUpdated: "Vorschau aktualisiert.",
	noticePreviewFailed: "Für diese Seite konnte keine Vorschau geladen werden.",
	noticeBulkFetching: (count) => `Lade Vorschauen für ${count} ${count === 1 ? "Link" : "Links"}…`,
	noticeBulkAlreadyComplete: "Alle Links haben bereits eine Vorschau.",
	noticeBulkDone: (updated, total) => `Vorschauen für ${updated} von ${total} Links aktualisiert.`,
	noticeBulkNoneLoaded: "Es konnten keine neuen Vorschauen geladen werden.",
	noticeBulkOffline: "Das Laden von Vorschauen ist in den Einstellungen deaktiviert.",
	noticeBulkInProgress: "Vorschauen werden bereits geladen.",
	noticeConverted: "Notiz in ein TidyLinks-Board umgewandelt.",
	noticeConvertedWithExtra: "Umgewandelt. Zusätzlicher Text wurde am Ende der Markdown-Datei behalten.",
	noticeConvertedBack: "Board zurück in Markdown umgewandelt.",
	noticeAlreadyBoard: "Diese Notiz ist bereits ein TidyLinks-Board.",
	noticeNotABoard: "Diese Notiz ist kein TidyLinks-Board.",
	noticeRenameFailed: "Die Notiz konnte nicht umbenannt werden.",
	noticeTitleEmpty: "Der Titel darf nicht leer sein.",
	noticeTooManyUrls: (limit) => `Es wurden nur die ersten ${limit} URLs auf einmal hinzugefügt.`,
	noticeCleanupNone: "Keine ungenutzten Bilder gefunden.",
	noticeCleanupDone: (count) =>
		`${count} ungenutzte${count === 1 ? "s Bild" : " Bilder"} in den Papierkorb verschoben.`,
	settingsLanguageName: "Sprache",
	settingsLanguageDesc: "Sprache der Plugin-Oberfläche wählen. Deine Notizen und Links werden nicht übersetzt.",
	settingsAppearanceHeading: "Darstellung",
	settingsDefaultViewName: "Standardansicht",
	settingsDefaultViewDesc: "Ansicht für neu erstellte Boards.",
	settingsPreviewsHeading: "Vorschauen & Datenschutz",
	settingsFetchPreviewsName: "Link-Vorschauen automatisch laden",
	settingsFetchPreviewsDesc:
		"Ruft ausschließlich die hinzugefügte Webseite direkt ab (inkl. Vorschaubild und Favicon). Keine Drittanbieter-Dienste. Zum Offline-Arbeiten deaktivieren.",
	settingsCacheImagesName: "Vorschaubilder lokal speichern",
	settingsCacheImagesDesc:
		"Speichert geladene Cover und Favicons im Vault, damit sie offline funktionieren und nicht kaputtgehen, wenn Seiten Bild-URLs ändern.",
	settingsAssetFolderName: "Asset-Ordner",
	settingsAssetFolderDesc: "Ordner im Vault für zwischengespeicherte und eigene Vorschaubilder.",
	settingsHideAssetFolderName: "Asset-Ordner im Datei-Explorer ausblenden",
	settingsHideAssetFolderDesc: "Hält den Datei-Explorer sauber; die Bilder werden trotzdem normal synchronisiert.",
	settingsCleanupAssetsName: "Ungenutzte Bilder aufräumen",
	settingsCleanupAssetsDesc:
		"Prüft alle TidyLinks-Boards im Vault und verschiebt nicht mehr verwendete Bilder im Asset-Ordner in den Papierkorb.",
	settingsCleanupAssetsBtn: "Aufräumen",
	settingsCleanupAssetsRunning: "Prüfe…",
	settingsTimeoutName: "Zeitlimit für Vorschauen",
	settingsTimeoutDesc: "Sekunden, bevor automatisch die ruhige Domain-Karte gezeigt wird.",
	settingsBehaviorHeading: "Verhalten",
	settingsStripTrackingName: "Tracking-Parameter entfernen",
	settingsStripTrackingDesc: "Entfernt beim Hinzufügen automatisch Parameter wie utm_source, fbclid, gclid und si.",
};

const ES: Strings = {
	defaultGroup: "Enlaces",
	newBoardName: "Nuevo tablero de enlaces",
	cmdCreateBoard: "Crear nuevo tablero",
	cmdConvertToBoard: "Convertir nota actual en un tablero",
	cmdConvertToMarkdown: "Convertir tablero de vuelta a Markdown",
	cmdOpenAsMarkdown: "Abrir tablero actual como Markdown",
	cmdOpenAsBoard: "Abrir nota actual como tablero",
	cmdAddLink: "Añadir enlace al tablero actual",
	cmdLoadMissingPreviews: "Cargar vistas previas faltantes en este tablero",
	menuConvertToBoard: "Convertir en un tablero TidyLinks",
	menuCreateBoardInFolder: "Nuevo tablero TidyLinks",
	addLink: "Enlace",
	moreOptions: "Más opciones",
	newGroup: "Nuevo grupo",
	renameGroup: "Renombrar grupo",
	deleteGroup: "Eliminar grupo",
	loadMissingPreviews: "Cargar vistas previas faltantes",
	stripTracking: "Eliminar rastreo",
	on: "Activado",
	off: "Desactivado",
	collapseGroups: "Contraer grupos",
	expandGroups: "Expandir grupos",
	openAsMarkdown: "Abrir como Markdown",
	convertToMarkdown: "Volver a Markdown",
	searchPlaceholder: "Buscar por título, sitio o nota…",
	viewCards: "Tarjetas",
	viewList: "Lista",
	viewChooseAria: "Elegir vista",
	filterAll: "Todos",
	filterPinned: "Fijados",
	emptyBoardMeta: "Tablero vacío",
	boardMeta: (links, groups) =>
		`${links} ${links === 1 ? "enlace" : "enlaces"} en ${groups} ${groups === 1 ? "grupo" : "grupos"}`,
	emptyGroupHint: "Todavía no hay enlaces en este grupo: arrastra uno aquí o añade un enlace.",
	emptyTitle: "Aún no hay enlaces guardados",
	emptySubtitle: "Pega una URL con Ctrl/Cmd+V o pulsa el botón. El título y la vista previa se cargan automáticamente.",
	emptyAddFirst: "Añadir primer enlace",
	noMatches: (query) => `Sin resultados para «${query}»`,
	resetSearch: "Restablecer búsqueda",
	pasteHint: "Consejo: pega una URL en cualquier parte del tablero o arrastra tarjetas para ordenarlas.",
	pin: "Fijar",
	unpin: "Desfijar",
	edit: "Editar",
	setCustomImage: "Imagen de vista previa personalizada",
	remove: "Eliminar",
	openLink: "Abrir enlace",
	copyUrl: "Copiar URL",
	moveUp: "Subir",
	moveDown: "Bajar",
	moveToGroup: "Mover al grupo",
	refreshPreview: "Actualizar vista previa",
	modalAddTitle: "Añadir enlace",
	modalEditTitle: "Editar enlace",
	labelUrl: "URL",
	labelTitle: "Título",
	labelTitleOptional: "(se carga automáticamente si se deja vacío)",
	placeholderTitle: "Título personalizado opcional",
	labelNote: "Nota breve",
	labelNoteOptional: "(opcional)",
	placeholderNote: "p. ej., Reservar con dos semanas de antelación",
	labelCoverImage: "Imagen de vista previa",
	coverChooseFile: "Elegir imagen",
	coverPaste: "Pegar imagen",
	coverRemove: "Quitar",
	coverUrlPlaceholder: "O pega una URL de imagen (https://…)",
	coverApplyUrl: "Aplicar",
	coverLoading: "Guardando imagen…",
	coverNoneHint: "Opcional: elige un archivo, pega desde el portapapeles (Ctrl/Cmd+V) o introduce una URL de imagen.",
	coverInvalidImage: "Formato no compatible. Usa JPG, PNG, WebP, GIF o AVIF.",
	coverTooLarge: "La imagen es demasiado grande (máx. 5 MB).",
	coverClipboardEmpty: "No se encontró ninguna imagen en el portapapeles.",
	coverClipboardUnsupported: "Pega la imagen directamente con Ctrl/Cmd+V.",
	coverUrlInvalid: "Introduce una URL de imagen http(s) válida.",
	coverUrlFailed: "No se pudo cargar la imagen desde esta URL.",
	labelGroup: "Grupo",
	labelNoImage: "Sin imagen de vista previa",
	labelPinned: "Fijar arriba",
	btnCancel: "Cancelar",
	btnSave: "Guardar",
	btnAdd: "Añadir",
	btnCreate: "Crear",
	btnDelete: "Eliminar",
	btnUndo: "Deshacer",
	dupWarning: (title) => `Aviso: «${title}» ya está en este tablero.`,
	modalNewGroupTitle: "Nuevo grupo",
	modalRenameGroupTitle: "Renombrar grupo",
	placeholderGroupName: "p. ej., Lecturas o viajes",
	confirmDeleteGroupTitle: "¿Eliminar grupo?",
	confirmDeleteGroupBody: (name, count, fallback) =>
		count > 0
			? `¿Eliminar «${name}»? Sus ${count} ${count === 1 ? "enlace se moverá" : "enlaces se moverán"} a «${fallback}».`
			: `¿Eliminar el grupo vacío «${name}»?`,
	noticeInvalidUrl: "Introduce una URL http(s) válida.",
	noticeTrackingStripped: "Parámetros de rastreo eliminados.",
	noticeLinkAdded: "Enlace añadido.",
	noticeLinkAddedNoPreview: "Enlace guardado sin imagen de vista previa.",
	noticeLinksAdded: (count) => `${count} enlaces añadidos.`,
	noticeDuplicate: (title) => `«${title}» ya está en este tablero.`,
	noticeSaved: "Cambios guardados.",
	noticePinned: "Fijado arriba.",
	noticeUnpinned: "Desfijado.",
	noticeRemoved: "Enlace eliminado.",
	noticeRestored: "Enlace restaurado.",
	noticeCopiedUrl: "URL copiada.",
	noticeGroupCreated: (name) => `Grupo «${name}» creado.`,
	noticeGroupRenamed: (name) => `Grupo renombrado a «${name}».`,
	noticeGroupDeleted: (name) => `Grupo «${name}» eliminado.`,
	noticeLastGroupCannotDelete: "Un tablero necesita al menos un grupo.",
	noticeTrackingOn: "Se eliminarán los parámetros de rastreo.",
	noticeTrackingOff: "Se conservarán los parámetros de rastreo.",
	noticePreviewUpdated: "Vista previa actualizada.",
	noticePreviewFailed: "No se pudo cargar una vista previa para esta página.",
	noticeBulkFetching: (count) => `Cargando vistas previas para ${count} ${count === 1 ? "enlace" : "enlaces"}…`,
	noticeBulkAlreadyComplete: "Todos los enlaces ya tienen vista previa.",
	noticeBulkDone: (updated, total) => `Vistas previas actualizadas para ${updated} de ${total} enlaces.`,
	noticeBulkNoneLoaded: "No se pudieron cargar nuevas vistas previas.",
	noticeBulkOffline: "La carga automática de vistas previas está desactivada en los ajustes.",
	noticeBulkInProgress: "Las vistas previas ya se están cargando.",
	noticeConverted: "Nota convertida en un tablero TidyLinks.",
	noticeConvertedWithExtra: "Convertido. El texto adicional se conservó al final del archivo Markdown.",
	noticeConvertedBack: "Tablero convertido de vuelta a Markdown.",
	noticeAlreadyBoard: "Esta nota ya es un tablero TidyLinks.",
	noticeNotABoard: "Esta nota no es un tablero TidyLinks.",
	noticeRenameFailed: "No se pudo renombrar la nota.",
	noticeTitleEmpty: "El título de la nota no puede estar vacío.",
	noticeTooManyUrls: (limit) => `Solo se añadieron las primeras ${limit} URLs a la vez.`,
	noticeCleanupNone: "No se encontraron imágenes sin usar.",
	noticeCleanupDone: (count) =>
		`Se ${count === 1 ? "movió 1 imagen sin usar" : `movieron ${count} imágenes sin usar`} a la papelera.`,
	settingsLanguageName: "Idioma",
	settingsLanguageDesc: "Elige el idioma de la interfaz del plugin. Tus notas y enlaces no se traducen.",
	settingsAppearanceHeading: "Apariencia",
	settingsDefaultViewName: "Vista predeterminada",
	settingsDefaultViewDesc: "Diseño utilizado para los tableros recién creados.",
	settingsPreviewsHeading: "Vistas previas y privacidad",
	settingsFetchPreviewsName: "Cargar vistas previas automáticamente",
	settingsFetchPreviewsDesc:
		"Solo solicita directamente la página que añades (más su imagen y favicon). No se usan servicios de terceros. Desactívalo para trabajar sin conexión.",
	settingsCacheImagesName: "Guardar imágenes de vista previa localmente",
	settingsCacheImagesDesc:
		"Guarda las portadas y favicons descargados en tu bóveda para que funcionen sin conexión y no se rompan si el sitio cambia las URLs.",
	settingsAssetFolderName: "Carpeta de recursos",
	settingsAssetFolderDesc: "Carpeta de la bóveda donde se guardan las imágenes en caché y personalizadas.",
	settingsHideAssetFolderName: "Ocultar carpeta de recursos en el explorador",
	settingsHideAssetFolderDesc: "Mantiene limpio el explorador de archivos mientras las imágenes se sincronizan normalmente.",
	settingsCleanupAssetsName: "Limpiar imágenes sin usar",
	settingsCleanupAssetsDesc:
		"Analiza todos los tableros TidyLinks de la bóveda y mueve a la papelera las imágenes de la carpeta de recursos que ya no se usan.",
	settingsCleanupAssetsBtn: "Limpiar",
	settingsCleanupAssetsRunning: "Analizando…",
	settingsTimeoutName: "Tiempo límite de vista previa",
	settingsTimeoutDesc: "Segundos de espera antes de mostrar la tarjeta de dominio.",
	settingsBehaviorHeading: "Comportamiento",
	settingsStripTrackingName: "Eliminar parámetros de rastreo",
	settingsStripTrackingDesc: "Elimina automáticamente parámetros como utm_source, fbclid, gclid y si al añadir URLs.",
};

const FR: Strings = {
	defaultGroup: "Liens",
	newBoardName: "Nouveau tableau de liens",
	cmdCreateBoard: "Créer un nouveau tableau",
	cmdConvertToBoard: "Convertir la note actuelle en tableau",
	cmdConvertToMarkdown: "Reconvertir le tableau en Markdown",
	cmdOpenAsMarkdown: "Ouvrir le tableau actuel en Markdown",
	cmdOpenAsBoard: "Ouvrir la note actuelle en tableau",
	cmdAddLink: "Ajouter un lien au tableau actuel",
	cmdLoadMissingPreviews: "Charger les aperçus manquants sur ce tableau",
	menuConvertToBoard: "Convertir en tableau TidyLinks",
	menuCreateBoardInFolder: "Nouveau tableau TidyLinks",
	addLink: "Lien",
	moreOptions: "Plus d'options",
	newGroup: "Nouveau groupe",
	renameGroup: "Renommer le groupe",
	deleteGroup: "Supprimer le groupe",
	loadMissingPreviews: "Charger les aperçus manquants",
	stripTracking: "Nettoyer le suivi",
	on: "Activé",
	off: "Désactivé",
	collapseGroups: "Replier les groupes",
	expandGroups: "Déplier les groupes",
	openAsMarkdown: "Ouvrir en Markdown",
	convertToMarkdown: "Revenir en Markdown",
	searchPlaceholder: "Rechercher par titre, site ou note…",
	viewCards: "Cartes",
	viewList: "Liste",
	viewChooseAria: "Choisir l'affichage",
	filterAll: "Tous",
	filterPinned: "Épinglés",
	emptyBoardMeta: "Tableau vide",
	boardMeta: (links, groups) =>
		`${links} ${links === 1 ? "lien" : "liens"} dans ${groups} ${groups === 1 ? "groupe" : "groupes"}`,
	emptyGroupHint: "Aucun lien dans ce groupe — glissez-en un ici ou ajoutez un lien.",
	emptyTitle: "Aucun lien enregistré",
	emptySubtitle: "Collez une URL avec Ctrl/Cmd+V ou cliquez sur le bouton. Le titre et l'aperçu se chargent automatiquement.",
	emptyAddFirst: "Ajouter un premier lien",
	noMatches: (query) => `Aucun résultat pour « ${query} »`,
	resetSearch: "Réinitialiser la recherche",
	pasteHint: "Astuce : collez une URL n'importe où sur le tableau ou glissez les cartes pour les réorganiser.",
	pin: "Épingler",
	unpin: "Désépingler",
	edit: "Modifier",
	setCustomImage: "Image d'aperçu personnalisée",
	remove: "Supprimer",
	openLink: "Ouvrir le lien",
	copyUrl: "Copier l'URL",
	moveUp: "Monter",
	moveDown: "Descendre",
	moveToGroup: "Déplacer vers le groupe",
	refreshPreview: "Actualiser l'aperçu",
	modalAddTitle: "Ajouter un lien",
	modalEditTitle: "Modifier le lien",
	labelUrl: "URL",
	labelTitle: "Titre",
	labelTitleOptional: "(chargé automatiquement si vide)",
	placeholderTitle: "Titre personnalisé facultatif",
	labelNote: "Note courte",
	labelNoteOptional: "(facultatif)",
	placeholderNote: "ex. Réserver deux semaines à l'avance",
	labelCoverImage: "Image d'aperçu",
	coverChooseFile: "Choisir une image",
	coverPaste: "Coller l'image",
	coverRemove: "Retirer",
	coverUrlPlaceholder: "Ou collez une URL d'image (https://…)",
	coverApplyUrl: "Appliquer",
	coverLoading: "Enregistrement de l'image…",
	coverNoneHint: "Facultatif : choisissez un fichier, collez depuis le presse-papiers (Ctrl/Cmd+V) ou saisissez une URL d'image.",
	coverInvalidImage: "Format non pris en charge. Utilisez JPG, PNG, WebP, GIF ou AVIF.",
	coverTooLarge: "L'image est trop volumineuse (max. 5 Mo).",
	coverClipboardEmpty: "Aucune image trouvée dans le presse-papiers.",
	coverClipboardUnsupported: "Collez directement l'image avec Ctrl/Cmd+V.",
	coverUrlInvalid: "Veuillez saisir une URL d'image http(s) valide.",
	coverUrlFailed: "Impossible de charger l'image depuis cette URL.",
	labelGroup: "Groupe",
	labelNoImage: "Sans image d'aperçu",
	labelPinned: "Épingler en haut",
	btnCancel: "Annuler",
	btnSave: "Enregistrer",
	btnAdd: "Ajouter",
	btnCreate: "Créer",
	btnDelete: "Supprimer",
	btnUndo: "Annuler",
	dupWarning: (title) => `Remarque : « ${title} » est déjà sur ce tableau.`,
	modalNewGroupTitle: "Nouveau groupe",
	modalRenameGroupTitle: "Renommer le groupe",
	placeholderGroupName: "ex. Lectures ou voyages",
	confirmDeleteGroupTitle: "Supprimer le groupe ?",
	confirmDeleteGroupBody: (name, count, fallback) =>
		count > 0
			? `Supprimer « ${name} » ? Ses ${count} ${count === 1 ? "lien sera déplacé" : "liens seront déplacés"} vers « ${fallback} ».`
			: `Supprimer le groupe vide « ${name} » ?`,
	noticeInvalidUrl: "Veuillez saisir une URL http(s) valide.",
	noticeTrackingStripped: "Paramètres de suivi supprimés.",
	noticeLinkAdded: "Lien ajouté.",
	noticeLinkAddedNoPreview: "Lien enregistré sans image d'aperçu.",
	noticeLinksAdded: (count) => `${count} liens ajoutés.`,
	noticeDuplicate: (title) => `« ${title} » est déjà sur ce tableau.`,
	noticeSaved: "Modifications enregistrées.",
	noticePinned: "Épinglé en haut.",
	noticeUnpinned: "Désépinglé.",
	noticeRemoved: "Lien supprimé.",
	noticeRestored: "Lien restauré.",
	noticeCopiedUrl: "URL copiée.",
	noticeGroupCreated: (name) => `Groupe « ${name} » créé.`,
	noticeGroupRenamed: (name) => `Groupe renommé en « ${name} ».`,
	noticeGroupDeleted: (name) => `Groupe « ${name} » supprimé.`,
	noticeLastGroupCannotDelete: "Un tableau doit contenir au moins un groupe.",
	noticeTrackingOn: "Les paramètres de suivi seront supprimés.",
	noticeTrackingOff: "Les paramètres de suivi seront conservés.",
	noticePreviewUpdated: "Aperçu mis à jour.",
	noticePreviewFailed: "Impossible de charger un aperçu pour cette page.",
	noticeBulkFetching: (count) => `Chargement des aperçus pour ${count} ${count === 1 ? "lien" : "liens"}…`,
	noticeBulkAlreadyComplete: "Tous les liens ont déjà un aperçu.",
	noticeBulkDone: (updated, total) => `Aperçus mis à jour pour ${updated} sur ${total} liens.`,
	noticeBulkNoneLoaded: "Aucun nouvel aperçu n'a pu être chargé.",
	noticeBulkOffline: "Le chargement automatique des aperçus est désactivé dans les paramètres.",
	noticeBulkInProgress: "Les aperçus sont déjà en cours de chargement.",
	noticeConverted: "Note convertie en tableau TidyLinks.",
	noticeConvertedWithExtra: "Converti. Le texte supplémentaire a été conservé en bas du fichier Markdown.",
	noticeConvertedBack: "Tableau reconverti en Markdown.",
	noticeAlreadyBoard: "Cette note est déjà un tableau TidyLinks.",
	noticeNotABoard: "Cette note n'est pas un tableau TidyLinks.",
	noticeRenameFailed: "Impossible de renommer la note.",
	noticeTitleEmpty: "Le titre de la note ne peut pas être vide.",
	noticeTooManyUrls: (limit) => `Seules les ${limit} premières URLs ont été ajoutées à la fois.`,
	noticeCleanupNone: "Aucune image inutilisée trouvée.",
	noticeCleanupDone: (count) =>
		`${count} ${count === 1 ? "image inutilisée déplacée" : "images inutilisées déplacées"} vers la corbeille.`,
	settingsLanguageName: "Langue",
	settingsLanguageDesc: "Choisissez la langue de l'interface du plugin. Vos notes et liens ne sont pas traduits.",
	settingsAppearanceHeading: "Apparence",
	settingsDefaultViewName: "Affichage par défaut",
	settingsDefaultViewDesc: "Disposition utilisée pour les nouveaux tableaux.",
	settingsPreviewsHeading: "Aperçus et confidentialité",
	settingsFetchPreviewsName: "Charger les aperçus automatiquement",
	settingsFetchPreviewsDesc:
		"Interroge uniquement la page ajoutée directement (plus son image et son favicon). Aucun service tiers n'est utilisé. Désactivez pour rester hors ligne.",
	settingsCacheImagesName: "Enregistrer les images d'aperçu localement",
	settingsCacheImagesDesc:
		"Enregistre les couvertures et favicons dans votre coffre afin qu'ils fonctionnent hors ligne et ne se cassent pas lorsque les sites changent leurs URLs.",
	settingsAssetFolderName: "Dossier des ressources",
	settingsAssetFolderDesc: "Dossier du coffre où sont stockées les images en cache et personnalisées.",
	settingsHideAssetFolderName: "Masquer le dossier des ressources dans l'explorateur",
	settingsHideAssetFolderDesc: "Garde l'explorateur propre tout en synchronisant normalement les images.",
	settingsCleanupAssetsName: "Nettoyer les images inutilisées",
	settingsCleanupAssetsDesc:
		"Analyse tous les tableaux TidyLinks du coffre et place dans la corbeille les images non utilisées du dossier des ressources.",
	settingsCleanupAssetsBtn: "Nettoyer",
	settingsCleanupAssetsRunning: "Analyse…",
	settingsTimeoutName: "Délai d'attente des aperçus",
	settingsTimeoutDesc: "Secondes d'attente avant d'afficher la carte de domaine.",
	settingsBehaviorHeading: "Comportement",
	settingsStripTrackingName: "Supprimer les paramètres de suivi",
	settingsStripTrackingDesc: "Supprime automatiquement les paramètres comme utm_source, fbclid, gclid et si lors de l'ajout d'URLs.",
};

const TRANSLATIONS: Record<LanguageCode, Strings> = { en: EN, de: DE, es: ES, fr: FR };

let activeLanguage: LanguageCode = DEFAULT_LANGUAGE;

export function isLanguageCode(value: unknown): value is LanguageCode {
	return typeof value === "string" && value in TRANSLATIONS;
}

export function setLanguage(language: LanguageCode): void {
	activeLanguage = isLanguageCode(language) ? language : DEFAULT_LANGUAGE;
}

export function getLanguage(): LanguageCode {
	return activeLanguage;
}

export function t(language: LanguageCode = activeLanguage): Strings {
	return TRANSLATIONS[language] ?? TRANSLATIONS[DEFAULT_LANGUAGE];
}

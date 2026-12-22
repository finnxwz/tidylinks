import { App, Notice, normalizePath, PluginSettingTab, type SettingDefinitionItem } from "obsidian";
import { isLanguageCode, LANGUAGE_LABELS, t } from "./i18n";
import type TidyLinksPlugin from "./main";
import { cleanupUnusedAssets } from "./metadata";
import { DEFAULT_SETTINGS } from "./types";

export class TidyLinksSettingTab extends PluginSettingTab {
	private readonly plugin: TidyLinksPlugin;
	private cleaningUp = false;

	constructor(app: App, plugin: TidyLinksPlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	getSettingDefinitions(): SettingDefinitionItem[] {
		const strings = t();

		return [
			{
				name: strings.settingsLanguageName,
				desc: strings.settingsLanguageDesc,
				control: {
					type: "dropdown",
					key: "language",
					defaultValue: DEFAULT_SETTINGS.language,
					options: LANGUAGE_LABELS,
				},
			},
			{
				type: "group",
				heading: strings.settingsAppearanceHeading,
				items: [
					{
						name: strings.settingsDefaultViewName,
						desc: strings.settingsDefaultViewDesc,
						control: {
							type: "dropdown",
							key: "defaultView",
							defaultValue: DEFAULT_SETTINGS.defaultView,
							options: {
								grid: strings.viewCards,
								list: strings.viewList,
							},
						},
					},
				],
			},
			{
				type: "group",
				heading: strings.settingsPreviewsHeading,
				items: [
					{
						name: strings.settingsFetchPreviewsName,
						desc: strings.settingsFetchPreviewsDesc,
						control: {
							type: "toggle",
							key: "fetchPreviews",
							defaultValue: DEFAULT_SETTINGS.fetchPreviews,
						},
					},
					{
						name: strings.settingsCacheImagesName,
						desc: strings.settingsCacheImagesDesc,
						visible: () => this.plugin.settings.fetchPreviews,
						control: {
							type: "toggle",
							key: "cacheImagesLocally",
							defaultValue: DEFAULT_SETTINGS.cacheImagesLocally,
						},
					},
					{
						name: strings.settingsTimeoutName,
						desc: strings.settingsTimeoutDesc,
						visible: () => this.plugin.settings.fetchPreviews,
						control: {
							type: "slider",
							key: "fetchTimeoutSeconds",
							defaultValue: DEFAULT_SETTINGS.fetchTimeoutSeconds,
							min: 2,
							max: 12,
							step: 1,
						},
					},
					{
						name: strings.settingsAssetFolderName,
						desc: strings.settingsAssetFolderDesc,
						control: {
							type: "text",
							key: "assetFolder",
							defaultValue: DEFAULT_SETTINGS.assetFolder,
							placeholder: "_tidylinks-assets",
						},
					},
					{
						name: strings.settingsHideAssetFolderName,
						desc: strings.settingsHideAssetFolderDesc,
						control: {
							type: "toggle",
							key: "hideAssetFolder",
							defaultValue: DEFAULT_SETTINGS.hideAssetFolder,
						},
					},
					{
						name: strings.settingsCleanupAssetsName,
						desc: strings.settingsCleanupAssetsDesc,
						disabled: () => this.cleaningUp,
						action: () => {
							void this.runAssetCleanup();
						},
					},
				],
			},
			{
				type: "group",
				heading: strings.settingsBehaviorHeading,
				items: [
					{
						name: strings.settingsStripTrackingName,
						desc: strings.settingsStripTrackingDesc,
						control: {
							type: "toggle",
							key: "stripTracking",
							defaultValue: DEFAULT_SETTINGS.stripTracking,
						},
					},
				],
			},
		];
	}

	getControlValue(key: string): unknown {
		switch (key) {
			case "language":
				return this.plugin.settings.language;
			case "defaultView":
				return this.plugin.settings.defaultView;
			case "fetchPreviews":
				return this.plugin.settings.fetchPreviews;
			case "cacheImagesLocally":
				return this.plugin.settings.cacheImagesLocally;
			case "fetchTimeoutSeconds":
				return this.plugin.settings.fetchTimeoutSeconds;
			case "assetFolder":
				return this.plugin.settings.assetFolder;
			case "hideAssetFolder":
				return this.plugin.settings.hideAssetFolder;
			case "stripTracking":
				return this.plugin.settings.stripTracking;
			default:
				return undefined;
		}
	}

	async setControlValue(key: string, value: unknown): Promise<void> {
		switch (key) {
			case "language":
				if (!isLanguageCode(value)) return;
				this.plugin.settings.language = value;
				await this.plugin.saveSettings();
				this.update();
				return;
			case "defaultView":
				this.plugin.settings.defaultView = value === "list" ? "list" : "grid";
				await this.plugin.saveSettings();
				return;
			case "fetchPreviews":
				if (typeof value !== "boolean") return;
				this.plugin.settings.fetchPreviews = value;
				await this.plugin.saveSettings();
				this.update();
				return;
			case "cacheImagesLocally":
				if (typeof value !== "boolean") return;
				this.plugin.settings.cacheImagesLocally = value;
				await this.plugin.saveSettings();
				return;
			case "fetchTimeoutSeconds":
				if (typeof value !== "number" || !Number.isFinite(value)) return;
				this.plugin.settings.fetchTimeoutSeconds = Math.max(2, Math.min(12, Math.round(value)));
				await this.plugin.saveSettings();
				return;
			case "assetFolder":
				if (typeof value !== "string") return;
				this.plugin.settings.assetFolder = value.trim() ? normalizePath(value.trim()) : "_tidylinks-assets";
				await this.plugin.saveSettings();
				return;
			case "hideAssetFolder":
				if (typeof value !== "boolean") return;
				this.plugin.settings.hideAssetFolder = value;
				await this.plugin.saveSettings();
				return;
			case "stripTracking":
				if (typeof value !== "boolean") return;
				this.plugin.settings.stripTracking = value;
				await this.plugin.saveSettings();
				return;
			default:
				return;
		}
	}

	private async runAssetCleanup(): Promise<void> {
		if (this.cleaningUp) return;
		this.cleaningUp = true;
		this.update();
		try {
			const s = t();
			const { removed } = await cleanupUnusedAssets(this.app, this.plugin.settings.assetFolder);
			new Notice(removed === 0 ? s.noticeCleanupNone : s.noticeCleanupDone(removed));
		} finally {
			this.cleaningUp = false;
			this.update();
		}
	}
}

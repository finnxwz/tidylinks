import { App, Notice, normalizePath, PluginSettingTab, Setting } from "obsidian";
import { isLanguageCode, LANGUAGE_LABELS, t } from "./i18n";
import type TidyLinksPlugin from "./main";
import { cleanupUnusedAssets } from "./metadata";
import type { BoardViewMode } from "./types";

export class TidyLinksSettingTab extends PluginSettingTab {
	private readonly plugin: TidyLinksPlugin;

	constructor(app: App, plugin: TidyLinksPlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	display(): void {
		const strings = t();
		const { containerEl } = this;
		containerEl.empty();

		new Setting(containerEl)
			.setName(strings.settingsLanguageName)
			.setDesc(strings.settingsLanguageDesc)
			.addDropdown((dropdown) => {
				for (const [code, label] of Object.entries(LANGUAGE_LABELS)) {
					dropdown.addOption(code, label);
				}
				dropdown.setValue(this.plugin.settings.language).onChange(async (value) => {
					if (!isLanguageCode(value)) return;
					this.plugin.settings.language = value;
					await this.plugin.saveSettings();
					this.display();
				});
			});

		new Setting(containerEl).setName(strings.settingsAppearanceHeading).setHeading();

		new Setting(containerEl)
			.setName(strings.settingsDefaultViewName)
			.setDesc(strings.settingsDefaultViewDesc)
			.addDropdown((dropdown) =>
				dropdown
					.addOption("grid", strings.viewCards)
					.addOption("list", strings.viewList)
					.setValue(this.plugin.settings.defaultView)
					.onChange(async (value) => {
						this.plugin.settings.defaultView = value === "list" ? ("list" as BoardViewMode) : "grid";
						await this.plugin.saveSettings();
					})
			);

		new Setting(containerEl).setName(strings.settingsPreviewsHeading).setHeading();

		new Setting(containerEl)
			.setName(strings.settingsFetchPreviewsName)
			.setDesc(strings.settingsFetchPreviewsDesc)
			.addToggle((toggle) =>
				toggle.setValue(this.plugin.settings.fetchPreviews).onChange(async (value) => {
					this.plugin.settings.fetchPreviews = value;
					await this.plugin.saveSettings();
					this.display();
				})
			);

		if (this.plugin.settings.fetchPreviews) {
			new Setting(containerEl)
				.setName(strings.settingsCacheImagesName)
				.setDesc(strings.settingsCacheImagesDesc)
				.addToggle((toggle) =>
					toggle.setValue(this.plugin.settings.cacheImagesLocally).onChange(async (value) => {
						this.plugin.settings.cacheImagesLocally = value;
						await this.plugin.saveSettings();
						this.display();
					})
				);

			new Setting(containerEl)
				.setName(strings.settingsTimeoutName)
				.setDesc(strings.settingsTimeoutDesc)
				.addSlider((slider) =>
					slider
						.setLimits(2, 12, 1)
						.setValue(this.plugin.settings.fetchTimeoutSeconds)
						.setDynamicTooltip()
						.onChange(async (value) => {
							this.plugin.settings.fetchTimeoutSeconds = value;
							await this.plugin.saveSettings();
						})
				);
		}

		new Setting(containerEl)
			.setName(strings.settingsAssetFolderName)
			.setDesc(strings.settingsAssetFolderDesc)
			.addText((text) =>
				text
					.setPlaceholder("_tidylinks-assets")
					.setValue(this.plugin.settings.assetFolder)
					.onChange(async (value) => {
						const cleaned = value.trim() ? normalizePath(value.trim()) : "_tidylinks-assets";
						this.plugin.settings.assetFolder = cleaned;
						await this.plugin.saveSettings();
					})
			);

		new Setting(containerEl)
			.setName(strings.settingsHideAssetFolderName)
			.setDesc(strings.settingsHideAssetFolderDesc)
			.addToggle((toggle) =>
				toggle.setValue(this.plugin.settings.hideAssetFolder).onChange(async (value) => {
					this.plugin.settings.hideAssetFolder = value;
					await this.plugin.saveSettings();
				})
			);

		new Setting(containerEl)
			.setName(strings.settingsCleanupAssetsName)
			.setDesc(strings.settingsCleanupAssetsDesc)
			.addButton((button) =>
				button.setButtonText(strings.settingsCleanupAssetsBtn).onClick(async () => {
					const s = t();
					button.setDisabled(true);
					button.setButtonText(s.settingsCleanupAssetsRunning);
					try {
						const { removed } = await cleanupUnusedAssets(
							this.app,
							this.plugin.settings.assetFolder
						);
						new Notice(removed === 0 ? s.noticeCleanupNone : s.noticeCleanupDone(removed));
					} finally {
						button.setDisabled(false);
						button.setButtonText(t().settingsCleanupAssetsBtn);
					}
				})
			);

		new Setting(containerEl).setName(strings.settingsBehaviorHeading).setHeading();

		new Setting(containerEl)
			.setName(strings.settingsStripTrackingName)
			.setDesc(strings.settingsStripTrackingDesc)
			.addToggle((toggle) =>
				toggle.setValue(this.plugin.settings.stripTracking).onChange(async (value) => {
					this.plugin.settings.stripTracking = value;
					await this.plugin.saveSettings();
				})
			);
	}
}

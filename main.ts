import {
	App,
	Modal,
	Notice,
	Plugin,
	PluginSettingTab,
	Setting,
	SettingDefinitionItem,
	TFile,
	normalizePath,
	requireApiVersion,
} from 'obsidian';
import {
	ExtractOptions,
	OutputFormat,
	buildDistilledNote,
	extractHighlights,
	resolveUniquePath,
} from './src/extractor';
import { LangSetting, ResolvedLang, Strings, getStrings, resolveLanguage } from './src/i18n';
import { getReleaseNote } from './src/release_notes';

export interface ExtractHighlightsSettings {
	language: LangSetting;
	keepTimestamps: boolean;
	keepHeadings: boolean;
	includeHtmlMark: boolean;
	includeBold: boolean;
	stripHighlightSyntax: boolean;
	outputFormat: OutputFormat;
	targetFolder: string;
	fileSuffix: string;
	noteType: string;
	includeSourceLink: boolean;
	deleteOriginal: boolean;
	confirmDeleteOriginal: boolean;
	showReleaseNotes: boolean;
	lastSeenVersion: string;
}

const DEFAULTS: ExtractHighlightsSettings = {
	language: 'auto',
	keepTimestamps: true,
	keepHeadings: true,
	includeHtmlMark: true,
	includeBold: false,
	stripHighlightSyntax: false,
	outputFormat: 'bullets',
	targetFolder: '',
	fileSuffix: '',
	noteType: '',
	includeSourceLink: true,
	deleteOriginal: false,
	confirmDeleteOriginal: true,
	showReleaseNotes: true,
	lastSeenVersion: '',
};

export default class ExtractHighlightsPlugin extends Plugin {
	settings: ExtractHighlightsSettings = { ...DEFAULTS };

	resolvedLang(): ResolvedLang {
		return resolveLanguage(this.settings.language);
	}

	t(): Strings {
		return getStrings(this.resolvedLang());
	}

	extractOptions(): ExtractOptions {
		return {
			keepTimestamps: this.settings.keepTimestamps,
			keepHeadings: this.settings.keepHeadings,
			includeHtmlMark: this.settings.includeHtmlMark,
			includeBold: this.settings.includeBold,
			stripHighlightSyntax: this.settings.stripHighlightSyntax,
			outputFormat: this.settings.outputFormat,
		};
	}

	async onload() {
		const saved = (await this.loadData()) as Partial<ExtractHighlightsSettings> | null;
		this.settings = { ...DEFAULTS, ...(saved ?? {}) };

		const t = this.t();

		this.addCommand({
			id: 'extract-to-note',
			name: t.cmdExtract,
			callback: () => { void this.extractActiveNote(this.extractOptions(), this.settings.deleteOriginal); },
		});

		this.addCommand({
			id: 'extract-with-options',
			name: t.cmdExtractOptions,
			callback: () => { void this.openPreviewModal(); },
		});

		this.addCommand({
			id: 'copy-highlights-to-clipboard',
			name: t.cmdCopy,
			callback: () => { void this.copyActiveHighlights(this.extractOptions()); },
		});

		this.addCommand({
			id: 'show-whats-new',
			name: t.cmdWhatsNew,
			callback: () => new WhatsNewModal(this.app, this).open(),
		});

		this.addRibbonIcon('highlighter', t.ribbonTooltip, () => {
			void this.extractActiveNote(this.extractOptions(), this.settings.deleteOriginal);
		});

		this.addSettingTab(new ExtractHighlightsSettingTab(this.app, this));

		this.app.workspace.onLayoutReady(() => {
			void this.maybeShowWhatsNew();
		});
	}

	private async maybeShowWhatsNew() {
		const ver = this.manifest.version;
		if (!this.settings.showReleaseNotes || this.settings.lastSeenVersion === ver) return;
		const note = getReleaseNote(ver, this.resolvedLang());
		this.settings.lastSeenVersion = ver;
		await this.saveSettings();
		if (note) new WhatsNewModal(this.app, this).open();
	}

	async saveSettings() {
		await this.saveData(this.settings);
	}

	private async ensureFolderExists(folderPath: string) {
		const normalized = normalizePath(folderPath);
		if (!normalized || normalized === '/') return;
		const segments = normalized.split('/');
		let current = '';
		for (const seg of segments) {
			current = current ? `${current}/${seg}` : seg;
			if (!this.app.vault.getAbstractFileByPath(current)) {
				await this.app.vault.createFolder(current);
			}
		}
	}

	async extractActiveNote(opts: ExtractOptions, deleteOriginal: boolean) {
		const t = this.t();
		const file = this.app.workspace.getActiveFile();
		if (!file) {
			new Notice(t.noticeNoActiveFile);
			return;
		}

		const content = await this.app.vault.read(file);
		const result = extractHighlights(content, opts);
		if (result.count === 0) {
			new Notice(t.noticeNoHighlights);
			return;
		}

		const suffix = this.settings.fileSuffix.trim() || t.defaultSuffix;
		const noteType = this.settings.noteType.trim() || t.defaultNoteType;
		const folder = this.settings.targetFolder.trim()
			? this.settings.targetFolder.trim().replace(/^\/+|\/+$/g, '')
			: (file.parent && file.parent.path !== '/' ? file.parent.path : '');

		if (folder) {
			try {
				await this.ensureFolderExists(folder);
			} catch (e) {
				const msg = e instanceof Error ? e.message : String(e);
				new Notice(t.noticeCreateError(msg));
				return;
			}
		}

		const path = normalizePath(
			resolveUniquePath(folder, file.basename, suffix, (p) => !!this.app.vault.getAbstractFileByPath(normalizePath(p)))
		);
		const body = buildDistilledNote(file.basename, result, {
			noteType,
			titleSuffix: suffix,
			includeSourceLink: this.settings.includeSourceLink,
			videoLabel: t.videoLabel,
		});

		let newFile: TFile;
		try {
			newFile = await this.app.vault.create(path, body);
		} catch (e) {
			const msg = e instanceof Error ? e.message : String(e);
			new Notice(t.noticeCreateError(msg));
			return;
		}

		let trashed = false;
		if (deleteOriginal) {
			const ok = this.settings.confirmDeleteOriginal
				? await confirmTrash(this.app, t, file.basename)
				: true;
			if (ok) {
				try {
					await this.app.fileManager.trashFile(file);
					trashed = true;
				} catch (e) {
					const msg = e instanceof Error ? e.message : String(e);
					new Notice(t.noticeTrashError(msg));
				}
			}
		}

		await this.app.workspace.getLeaf(false).openFile(newFile);
		new Notice(t.noticeExtracted(result.count, trashed));
	}

	async copyActiveHighlights(opts: ExtractOptions) {
		const t = this.t();
		const file = this.app.workspace.getActiveFile();
		if (!file) {
			new Notice(t.noticeNoActiveFile);
			return;
		}
		const content = await this.app.vault.read(file);
		const result = extractHighlights(content, opts);
		if (result.count === 0) {
			new Notice(t.noticeNoHighlights);
			return;
		}
		await navigator.clipboard.writeText(result.markdownBody);
		new Notice(t.noticeCopied(result.count));
	}

	async openPreviewModal() {
		const t = this.t();
		const file = this.app.workspace.getActiveFile();
		if (!file) {
			new Notice(t.noticeNoActiveFile);
			return;
		}
		const content = await this.app.vault.read(file);
		new ExtractPreviewModal(this.app, this, content).open();
	}
}

function confirmTrash(app: App, t: Strings, fileName: string): Promise<boolean> {
	return new Promise((resolve) => {
		let settled = false;
		const modal = new (class extends Modal {
			onOpen() {
				const { contentEl } = this;
				contentEl.empty();
				contentEl.addClass('eh-confirm-modal');
				contentEl.createEl('h3', { text: t.confirmTrashTitle });
				contentEl.createEl('p', { text: t.confirmTrashBody(fileName) });
				const actions = contentEl.createDiv({ cls: 'eh-modal-actions' });
				actions.createEl('button', { text: t.previewBtnCancel }).addEventListener('click', () => {
					settled = true;
					this.close();
					resolve(false);
				});
				actions.createEl('button', { text: t.confirmTrashBtn, cls: 'mod-warning' }).addEventListener('click', () => {
					settled = true;
					this.close();
					resolve(true);
				});
			}
			onClose() {
				this.contentEl.empty();
				if (!settled) resolve(false);
			}
		})(app);
		modal.open();
	});
}

class ExtractPreviewModal extends Modal {
	private opts: ExtractOptions;
	private deleteOriginal: boolean;
	private statusEl!: HTMLElement;
	private previewEl!: HTMLElement;
	private createBtn!: HTMLButtonElement;
	private copyBtn!: HTMLButtonElement;

	constructor(app: App, private plugin: ExtractHighlightsPlugin, private sourceContent: string) {
		super(app);
		this.opts = plugin.extractOptions();
		this.deleteOriginal = plugin.settings.deleteOriginal;
	}

	onOpen() {
		const { contentEl } = this;
		const t = this.plugin.t();
		contentEl.empty();
		contentEl.addClass('eh-preview-modal');

		contentEl.createEl('h2', { text: t.previewTitle });
		this.statusEl = contentEl.createDiv({ cls: 'eh-preview-status' });

		new Setting(contentEl)
			.setName(t.setKeepHeadingsName)
			.addToggle((tog) => tog.setValue(this.opts.keepHeadings).onChange((v) => {
				this.opts.keepHeadings = v;
				this.refreshPreview();
			}));

		new Setting(contentEl)
			.setName(t.setKeepTimestampsName)
			.addToggle((tog) => tog.setValue(this.opts.keepTimestamps).onChange((v) => {
				this.opts.keepTimestamps = v;
				this.refreshPreview();
			}));

		new Setting(contentEl)
			.setName(t.setIncludeBoldName)
			.addToggle((tog) => tog.setValue(this.opts.includeBold).onChange((v) => {
				this.opts.includeBold = v;
				this.refreshPreview();
			}));

		new Setting(contentEl)
			.setName(t.setStripSyntaxName)
			.addToggle((tog) => tog.setValue(this.opts.stripHighlightSyntax).onChange((v) => {
				this.opts.stripHighlightSyntax = v;
				this.refreshPreview();
			}));

		new Setting(contentEl)
			.setName(t.setFormatName)
			.addDropdown((d) => d
				.addOption('bullets', t.formatBullets)
				.addOption('quotes', t.formatQuotes)
				.addOption('paragraphs', t.formatParagraphs)
				.setValue(this.opts.outputFormat)
				.onChange((v) => {
					this.opts.outputFormat = v as OutputFormat;
					this.refreshPreview();
				}));

		new Setting(contentEl)
			.setName(t.setDeleteOriginalName)
			.addToggle((tog) => tog.setValue(this.deleteOriginal).onChange((v) => {
				this.deleteOriginal = v;
			}));

		this.previewEl = contentEl.createEl('pre', { cls: 'eh-preview-box' });

		const actions = contentEl.createDiv({ cls: 'eh-modal-actions' });
		actions.createEl('button', { text: t.previewBtnCancel }).addEventListener('click', () => this.close());

		this.copyBtn = actions.createEl('button', { text: t.previewBtnCopy });
		this.copyBtn.addEventListener('click', () => {
			this.close();
			void this.plugin.copyActiveHighlights(this.opts);
		});

		this.createBtn = actions.createEl('button', { text: t.previewBtnCreate, cls: 'mod-cta' });
		this.createBtn.addEventListener('click', () => {
			this.close();
			void this.plugin.extractActiveNote(this.opts, this.deleteOriginal);
		});

		this.refreshPreview();
	}

	private refreshPreview() {
		const t = this.plugin.t();
		const res = extractHighlights(this.sourceContent, this.opts);
		if (res.count === 0) {
			this.statusEl.setText(t.previewEmpty);
			this.previewEl.setText('');
			this.createBtn.disabled = true;
			this.copyBtn.disabled = true;
		} else {
			this.statusEl.setText(t.previewFound(res.count));
			this.previewEl.setText(res.markdownBody);
			this.createBtn.disabled = false;
			this.copyBtn.disabled = false;
		}
	}

	onClose() {
		this.contentEl.empty();
	}
}

class WhatsNewModal extends Modal {
	constructor(app: App, private plugin: ExtractHighlightsPlugin) {
		super(app);
	}

	onOpen() {
		const { contentEl } = this;
		const t = this.plugin.t();
		const ver = this.plugin.manifest.version;
		const note = getReleaseNote(ver, this.plugin.resolvedLang());

		contentEl.empty();
		contentEl.addClass('eh-whatsnew-modal');
		contentEl.createEl('h2', { text: t.whatsNewTitle(ver) });

		const support = contentEl.createDiv({ cls: 'eh-whatsnew-support' });
		support.createEl('p', { cls: 'eh-whatsnew-support-text', text: t.whatsNewSupportText });
		const actions = support.createDiv({ cls: 'eh-whatsnew-support-actions' });
		actions.createEl('a', {
			text: t.whatsNewSupportBtn,
			cls: 'eh-whatsnew-kofi-btn',
			href: 'https://ko-fi.com/devidcode',
			attr: { target: '_blank', rel: 'noopener noreferrer' },
		});
		actions.createEl('a', {
			text: 'YouTube @DevidCode',
			cls: 'eh-whatsnew-secondary-link',
			href: 'https://www.youtube.com/@DevidCode',
			attr: { target: '_blank', rel: 'noopener noreferrer' },
		});
		actions.createEl('a', {
			text: t.whatsNewFeedback,
			cls: 'eh-whatsnew-secondary-link',
			href: 'https://github.com/DevidCode/obsidian-extract-highlights/issues',
			attr: { target: '_blank', rel: 'noopener noreferrer' },
		});

		if (note) {
			contentEl.createEl('h3', { text: t.whatsNewBenefits });
			const benUl = contentEl.createEl('ul');
			for (const line of note.benefits) benUl.createEl('li', { text: line });

			contentEl.createEl('h3', { text: t.whatsNewHowTo });
			const howOl = contentEl.createEl('ol');
			for (const line of note.howTo) howOl.createEl('li', { text: line });

			contentEl.createEl('h3', { text: t.whatsNewSummary });
			const sumUl = contentEl.createEl('ul');
			for (const line of note.summary) sumUl.createEl('li', { text: line });
		}

		new Setting(contentEl)
			.setName(t.whatsNewToggle)
			.addToggle((tog) => tog
				.setValue(this.plugin.settings.showReleaseNotes)
				.onChange(async (v) => {
					this.plugin.settings.showReleaseNotes = v;
					await this.plugin.saveSettings();
				}));

		const footer = contentEl.createDiv({ cls: 'eh-whatsnew-footer' });
		footer.createEl('button', { text: t.whatsNewClose, cls: 'mod-cta' })
			.addEventListener('click', () => this.close());
	}

	onClose() {
		this.contentEl.empty();
	}
}

class ExtractHighlightsSettingTab extends PluginSettingTab {
	constructor(app: App, private plugin: ExtractHighlightsPlugin) {
		super(app, plugin);
	}

	getControlValue(key: string): unknown {
		return this.plugin.settings[key as keyof ExtractHighlightsSettings];
	}

	async setControlValue(key: string, value: unknown): Promise<void> {
		(this.plugin.settings as unknown as Record<string, unknown>)[key] = value;
		await this.plugin.saveSettings();
		if (key === 'language') {
			if (requireApiVersion('1.13.0')) {
				this.update();
			}
		}
	}

	getSettingDefinitions(): SettingDefinitionItem[] {
		const t = this.plugin.t();
		return [
			{
				type: 'group',
				heading: t.setGeneralHeading,
				items: [
					{
						name: t.setLanguageName,
						desc: t.setLanguageDesc,
						control: {
							type: 'dropdown',
							key: 'language',
							options: {
								auto: t.setLangAuto,
								en: 'English',
								fr: 'Français',
							},
						},
					},
					{
						name: t.setReleaseNotesName,
						desc: t.setReleaseNotesDesc,
						control: { type: 'toggle', key: 'showReleaseNotes' },
					},
				],
			},
			{
				type: 'group',
				heading: t.setExtractionHeading,
				items: [
					{
						name: t.setKeepHeadingsName,
						desc: t.setKeepHeadingsDesc,
						control: { type: 'toggle', key: 'keepHeadings' },
					},
					{
						name: t.setKeepTimestampsName,
						desc: t.setKeepTimestampsDesc,
						control: { type: 'toggle', key: 'keepTimestamps' },
					},
					{
						name: t.setIncludeMarkName,
						desc: t.setIncludeMarkDesc,
						control: { type: 'toggle', key: 'includeHtmlMark' },
					},
					{
						name: t.setIncludeBoldName,
						desc: t.setIncludeBoldDesc,
						control: { type: 'toggle', key: 'includeBold' },
					},
					{
						name: t.setStripSyntaxName,
						desc: t.setStripSyntaxDesc,
						control: { type: 'toggle', key: 'stripHighlightSyntax' },
					},
				],
			},
			{
				type: 'group',
				heading: t.setOutputHeading,
				items: [
					{
						name: t.setFormatName,
						desc: t.setFormatDesc,
						control: {
							type: 'dropdown',
							key: 'outputFormat',
							options: {
								bullets: t.formatBullets,
								quotes: t.formatQuotes,
								paragraphs: t.formatParagraphs,
							},
						},
					},
					{
						name: t.setTargetFolderName,
						desc: t.setTargetFolderDesc,
						control: {
							type: 'text',
							key: 'targetFolder',
							placeholder: t.setTargetFolderPlaceholder,
						},
					},
					{
						name: t.setFileSuffixName,
						desc: t.setFileSuffixDesc,
						control: {
							type: 'text',
							key: 'fileSuffix',
							placeholder: t.defaultSuffix,
						},
					},
					{
						name: t.setNoteTypeName,
						desc: t.setNoteTypeDesc,
						control: {
							type: 'text',
							key: 'noteType',
							placeholder: t.defaultNoteType,
						},
					},
					{
						name: t.setIncludeSourceName,
						desc: t.setIncludeSourceDesc,
						control: { type: 'toggle', key: 'includeSourceLink' },
					},
					{
						name: t.setDeleteOriginalName,
						desc: t.setDeleteOriginalDesc,
						control: { type: 'toggle', key: 'deleteOriginal' },
					},
					{
						name: t.setConfirmDeleteName,
						desc: t.setConfirmDeleteDesc,
						control: { type: 'toggle', key: 'confirmDeleteOriginal' },
					},
				],
			},
		];
	}

	display() {
		this.renderLegacy();
	}

	private renderLegacy() {
		const { containerEl } = this;
		containerEl.empty();
		const s = this.plugin.settings;
		const t = this.plugin.t();

		new Setting(containerEl).setName(t.setGeneralHeading).setHeading();

		new Setting(containerEl)
			.setName(t.setLanguageName)
			.setDesc(t.setLanguageDesc)
			.addDropdown((d) => d
				.addOption('auto', t.setLangAuto)
				.addOption('en', 'English')
				.addOption('fr', 'Français')
				.setValue(s.language)
				.onChange(async (v) => {
					s.language = v as LangSetting;
					await this.plugin.saveSettings();
					this.renderLegacy();
				}));

		new Setting(containerEl)
			.setName(t.setReleaseNotesName)
			.setDesc(t.setReleaseNotesDesc)
			.addToggle((tog) => tog.setValue(s.showReleaseNotes)
				.onChange(async (v) => { s.showReleaseNotes = v; await this.plugin.saveSettings(); }));

		new Setting(containerEl).setName(t.setExtractionHeading).setHeading();

		new Setting(containerEl)
			.setName(t.setKeepHeadingsName)
			.setDesc(t.setKeepHeadingsDesc)
			.addToggle((tog) => tog.setValue(s.keepHeadings)
				.onChange(async (v) => { s.keepHeadings = v; await this.plugin.saveSettings(); }));

		new Setting(containerEl)
			.setName(t.setKeepTimestampsName)
			.setDesc(t.setKeepTimestampsDesc)
			.addToggle((tog) => tog.setValue(s.keepTimestamps)
				.onChange(async (v) => { s.keepTimestamps = v; await this.plugin.saveSettings(); }));

		new Setting(containerEl)
			.setName(t.setIncludeMarkName)
			.setDesc(t.setIncludeMarkDesc)
			.addToggle((tog) => tog.setValue(s.includeHtmlMark)
				.onChange(async (v) => { s.includeHtmlMark = v; await this.plugin.saveSettings(); }));

		new Setting(containerEl)
			.setName(t.setIncludeBoldName)
			.setDesc(t.setIncludeBoldDesc)
			.addToggle((tog) => tog.setValue(s.includeBold)
				.onChange(async (v) => { s.includeBold = v; await this.plugin.saveSettings(); }));

		new Setting(containerEl)
			.setName(t.setStripSyntaxName)
			.setDesc(t.setStripSyntaxDesc)
			.addToggle((tog) => tog.setValue(s.stripHighlightSyntax)
				.onChange(async (v) => { s.stripHighlightSyntax = v; await this.plugin.saveSettings(); }));

		new Setting(containerEl).setName(t.setOutputHeading).setHeading();

		new Setting(containerEl)
			.setName(t.setFormatName)
			.setDesc(t.setFormatDesc)
			.addDropdown((d) => d
				.addOption('bullets', t.formatBullets)
				.addOption('quotes', t.formatQuotes)
				.addOption('paragraphs', t.formatParagraphs)
				.setValue(s.outputFormat)
				.onChange(async (v) => { s.outputFormat = v as OutputFormat; await this.plugin.saveSettings(); }));

		new Setting(containerEl)
			.setName(t.setTargetFolderName)
			.setDesc(t.setTargetFolderDesc)
			.addText((tx) => tx
				.setPlaceholder(t.setTargetFolderPlaceholder)
				.setValue(s.targetFolder)
				.onChange(async (v) => { s.targetFolder = v; await this.plugin.saveSettings(); }));

		new Setting(containerEl)
			.setName(t.setFileSuffixName)
			.setDesc(t.setFileSuffixDesc)
			.addText((tx) => tx
				.setPlaceholder(t.defaultSuffix)
				.setValue(s.fileSuffix)
				.onChange(async (v) => { s.fileSuffix = v; await this.plugin.saveSettings(); }));

		new Setting(containerEl)
			.setName(t.setNoteTypeName)
			.setDesc(t.setNoteTypeDesc)
			.addText((tx) => tx
				.setPlaceholder(t.defaultNoteType)
				.setValue(s.noteType)
				.onChange(async (v) => { s.noteType = v; await this.plugin.saveSettings(); }));

		new Setting(containerEl)
			.setName(t.setIncludeSourceName)
			.setDesc(t.setIncludeSourceDesc)
			.addToggle((tog) => tog.setValue(s.includeSourceLink)
				.onChange(async (v) => { s.includeSourceLink = v; await this.plugin.saveSettings(); }));

		new Setting(containerEl)
			.setName(t.setDeleteOriginalName)
			.setDesc(t.setDeleteOriginalDesc)
			.addToggle((tog) => tog.setValue(s.deleteOriginal)
				.onChange(async (v) => { s.deleteOriginal = v; await this.plugin.saveSettings(); }));

		new Setting(containerEl)
			.setName(t.setConfirmDeleteName)
			.setDesc(t.setConfirmDeleteDesc)
			.addToggle((tog) => tog.setValue(s.confirmDeleteOriginal)
				.onChange(async (v) => { s.confirmDeleteOriginal = v; await this.plugin.saveSettings(); }));
	}
}

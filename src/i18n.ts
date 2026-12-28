import { getLanguage } from 'obsidian';

export type LangSetting = 'auto' | 'en' | 'fr';
export type ResolvedLang = 'en' | 'fr';

export function resolveLanguage(setting: LangSetting): ResolvedLang {
	if (setting === 'en' || setting === 'fr') return setting;
	const appLang = (getLanguage() || 'en').toLowerCase();
	return appLang.startsWith('fr') ? 'fr' : 'en';
}

export interface Strings {
	pluginName: string;
	ribbonTooltip: string;
	cmdExtract: string;
	cmdExtractOptions: string;
	cmdCopy: string;
	cmdWhatsNew: string;
	noticeNoActiveFile: string;
	noticeNoHighlights: string;
	noticeExtracted: (count: number, deleted: boolean) => string;
	noticeCopied: (count: number) => string;
	noticeCreateError: (msg: string) => string;
	noticeTrashError: (msg: string) => string;
	defaultSuffix: string;
	defaultNoteType: string;
	videoLabel: string;
	previewTitle: string;
	previewFound: (count: number) => string;
	previewEmpty: string;
	previewBtnCreate: string;
	previewBtnCopy: string;
	previewBtnCancel: string;
	confirmTrashTitle: string;
	confirmTrashBody: (fileName: string) => string;
	confirmTrashBtn: string;
	setGeneralHeading: string;
	setExtractionHeading: string;
	setOutputHeading: string;
	setLanguageName: string;
	setLanguageDesc: string;
	setLangAuto: string;
	setKeepTimestampsName: string;
	setKeepTimestampsDesc: string;
	setKeepHeadingsName: string;
	setKeepHeadingsDesc: string;
	setIncludeMarkName: string;
	setIncludeMarkDesc: string;
	setIncludeBoldName: string;
	setIncludeBoldDesc: string;
	setStripSyntaxName: string;
	setStripSyntaxDesc: string;
	setFormatName: string;
	setFormatDesc: string;
	formatBullets: string;
	formatQuotes: string;
	formatParagraphs: string;
	setTargetFolderName: string;
	setTargetFolderDesc: string;
	setTargetFolderPlaceholder: string;
	setFileSuffixName: string;
	setFileSuffixDesc: string;
	setNoteTypeName: string;
	setNoteTypeDesc: string;
	setIncludeSourceName: string;
	setIncludeSourceDesc: string;
	setDeleteOriginalName: string;
	setDeleteOriginalDesc: string;
	setConfirmDeleteName: string;
	setConfirmDeleteDesc: string;
	setReleaseNotesName: string;
	setReleaseNotesDesc: string;
	whatsNewTitle: (v: string) => string;
	whatsNewSupportText: string;
	whatsNewSupportBtn: string;
	whatsNewFeedback: string;
	whatsNewBenefits: string;
	whatsNewHowTo: string;
	whatsNewSummary: string;
	whatsNewToggle: string;
	whatsNewClose: string;
}

const EN: Strings = {
	pluginName: 'Extract Highlights to Note',
	ribbonTooltip: 'Extract highlights to new note',
	cmdExtract: 'Extract highlights to new note',
	cmdExtractOptions: 'Extract highlights with preview & options…',
	cmdCopy: 'Copy extracted highlights to clipboard',
	cmdWhatsNew: "Show What's New (release notes)",
	noticeNoActiveFile: 'No active note open.',
	noticeNoHighlights: 'No highlights found in this note.',
	noticeExtracted: (n, del) =>
		`${n} highlight${n > 1 ? 's' : ''} extracted${del ? ' · original moved to trash' : ''}.`,
	noticeCopied: (n) => `${n} highlight${n > 1 ? 's' : ''} copied to clipboard.`,
	noticeCreateError: (msg) => `Could not create note: ${msg}`,
	noticeTrashError: (msg) => `Distilled note created, but could not trash original: ${msg}`,
	defaultSuffix: '— Highlights',
	defaultNoteType: 'highlights',
	videoLabel: 'Watch source video',
	previewTitle: 'Extract Highlights — Preview & Options',
	previewFound: (n) => `${n} highlight${n > 1 ? 's' : ''} ready to extract`,
	previewEmpty: 'No highlights match the current options.',
	previewBtnCreate: 'Create distilled note',
	previewBtnCopy: 'Copy to clipboard',
	previewBtnCancel: 'Cancel',
	confirmTrashTitle: 'Move original note to trash?',
	confirmTrashBody: (name) => `The distilled note has been created. Move "${name}" to trash?`,
	confirmTrashBtn: 'Move to trash',
	setGeneralHeading: 'General',
	setExtractionHeading: 'Extraction rules',
	setOutputHeading: 'Output note',
	setLanguageName: 'Interface language',
	setLanguageDesc: 'Auto follows your Obsidian language (English or French).',
	setLangAuto: 'Auto (follow Obsidian)',
	setKeepTimestampsName: 'Keep video timestamps',
	setKeepTimestampsDesc: 'Preserve timestamp links like [0:54](url) alongside highlighted lines from video transcripts.',
	setKeepHeadingsName: 'Keep section headings',
	setKeepHeadingsDesc: 'Preserve Markdown headings (#, ##, ###) that contain at least one highlight, skipping empty sections.',
	setIncludeMarkName: 'Include HTML <mark> tags',
	setIncludeMarkDesc: 'Extract <mark>...</mark> highlights in addition to standard ==...== syntax.',
	setIncludeBoldName: 'Include **bold** passages',
	setIncludeBoldDesc: 'Useful for Progressive Summarization when key ideas are marked in bold.',
	setStripSyntaxName: 'Remove highlight markers in output',
	setStripSyntaxDesc: 'Strip == and <mark> markers in the distilled note for clean reading.',
	setFormatName: 'Output format',
	setFormatDesc: 'Choose how extracted highlights are formatted in the new note.',
	formatBullets: 'Bullet list (- )',
	formatQuotes: 'Blockquotes (> )',
	formatParagraphs: 'Clean paragraphs',
	setTargetFolderName: 'Destination folder',
	setTargetFolderDesc: 'Leave empty to create the distilled note next to the source note. Missing folders are created automatically.',
	setTargetFolderPlaceholder: '0 Inbox',
	setFileSuffixName: 'Filename suffix',
	setFileSuffixDesc: 'Appended to the source note name (leave empty for automatic EN/FR default).',
	setNoteTypeName: 'Frontmatter type property',
	setNoteTypeDesc: 'Value written to `type:` in the new note frontmatter (leave empty to omit).',
	setIncludeSourceName: 'Link back to source note',
	setIncludeSourceDesc: 'Add `source: "[[Original Note]]"` in frontmatter.',
	setDeleteOriginalName: 'Move original note to trash after extraction',
	setDeleteOriginalDesc: 'Useful for temporary transcripts you do not need to keep once distilled.',
	setConfirmDeleteName: 'Ask confirmation before trashing original',
	setConfirmDeleteDesc: 'Shows a quick confirmation dialog before moving the source note to trash.',
	setReleaseNotesName: "Show What's New once after updates",
	setReleaseNotesDesc: 'Display a concise summary of benefits and how to use new features after an update.',
	whatsNewTitle: (v) => `Extract Highlights to Note v${v} — What's New`,
	whatsNewSupportText: 'This plugin is free and open source. If it saves you time, you can support development:',
	whatsNewSupportBtn: 'Support on Ko-fi',
	whatsNewFeedback: 'Feedback & ideas (GitHub)',
	whatsNewBenefits: 'Why this update matters',
	whatsNewHowTo: 'How to set it up & use it',
	whatsNewSummary: 'New in this release',
	whatsNewToggle: "Show What's New once after future updates",
	whatsNewClose: 'Got it',
};

const FR: Strings = {
	pluginName: 'Extract Highlights to Note',
	ribbonTooltip: 'Extraire les surlignages vers une nouvelle note',
	cmdExtract: 'Extraire les surlignages → nouvelle note',
	cmdExtractOptions: 'Extraire les surlignages avec aperçu et options…',
	cmdCopy: 'Copier les surlignages dans le presse-papiers',
	cmdWhatsNew: 'Afficher les nouveautés (notes de version)',
	noticeNoActiveFile: 'Aucune note active.',
	noticeNoHighlights: 'Aucun surlignage trouvé dans cette note.',
	noticeExtracted: (n, del) =>
		`${n} surlignage${n > 1 ? 's' : ''} extrait${n > 1 ? 's' : ''}${del ? ' · original mis à la corbeille' : ''}.`,
	noticeCopied: (n) => `${n} surlignage${n > 1 ? 's' : ''} copié${n > 1 ? 's' : ''} dans le presse-papiers.`,
	noticeCreateError: (msg) => `Erreur lors de la création de la note : ${msg}`,
	noticeTrashError: (msg) => `Note épurée créée, mais la suppression de l'originale a échoué : ${msg}`,
	defaultSuffix: '— surlignages',
	defaultNoteType: 'surlignages',
	videoLabel: 'Voir la vidéo source',
	previewTitle: 'Extraire les surlignages — Aperçu et options',
	previewFound: (n) => `${n} surlignage${n > 1 ? 's' : ''} prêt${n > 1 ? 's' : ''} à extraire`,
	previewEmpty: 'Aucun surlignage ne correspond aux options actuelles.',
	previewBtnCreate: 'Créer la note distillée',
	previewBtnCopy: 'Copier dans le presse-papiers',
	previewBtnCancel: 'Annuler',
	confirmTrashTitle: 'Mettre la note originale à la corbeille ?',
	confirmTrashBody: (name) => `La note distillée a été créée. Mettre « ${name} » à la corbeille ?`,
	confirmTrashBtn: 'Mettre à la corbeille',
	setGeneralHeading: 'Général',
	setExtractionHeading: 'Règles d\'extraction',
	setOutputHeading: 'Note créée',
	setLanguageName: 'Langue de l\'interface',
	setLanguageDesc: 'Auto suit la langue d\'Obsidian (français ou anglais).',
	setLangAuto: 'Automatique (suivre Obsidian)',
	setKeepTimestampsName: 'Conserver les timestamps vidéo',
	setKeepTimestampsDesc: 'Garde les liens horodatés comme [0:54](url) sur les lignes surlignées des transcriptions.',
	setKeepHeadingsName: 'Conserver les titres de sections',
	setKeepHeadingsDesc: 'Conserve uniquement les titres Markdown (#, ##, ###) qui contiennent au moins un surlignage.',
	setIncludeMarkName: 'Inclure les balises HTML <mark>',
	setIncludeMarkDesc: 'Extrait aussi les passages <mark>...</mark> en plus de la syntaxe ==...==.',
	setIncludeBoldName: 'Inclure les passages en **gras**',
	setIncludeBoldDesc: 'Pratique pour la méthode Progressive Summarization lorsque les idées clés sont en gras.',
	setStripSyntaxName: 'Nettoyer les marqueurs dans la note finale',
	setStripSyntaxDesc: 'Retire les == et <mark> dans la note extraite pour une lecture plus propre.',
	setFormatName: 'Format de sortie',
	setFormatDesc: 'Choisissez la présentation des passages extraits dans la nouvelle note.',
	formatBullets: 'Liste à puces (- )',
	formatQuotes: 'Citations (> )',
	formatParagraphs: 'Paragraphes propres',
	setTargetFolderName: 'Dossier de destination',
	setTargetFolderDesc: 'Laisser vide pour créer la note à côté de la note source. Les dossiers manquants sont créés automatiquement.',
	setTargetFolderPlaceholder: '0 Inbox',
	setFileSuffixName: 'Suffixe du nom de fichier',
	setFileSuffixDesc: 'Ajouté au nom de la note source (laisser vide pour le suffixe automatique FR/EN).',
	setNoteTypeName: 'Propriété frontmatter `type`',
	setNoteTypeDesc: 'Valeur écrite dans `type:` de l\'en-tête (laisser vide pour ne pas l\'ajouter).',
	setIncludeSourceName: 'Lien retour vers la note source',
	setIncludeSourceDesc: 'Ajoute `source: "[[Note originale]]"` dans l\'en-tête.',
	setDeleteOriginalName: 'Mettre la note originale à la corbeille',
	setDeleteOriginalDesc: 'Pratique pour les transcriptions temporaires devenues inutiles après distillation.',
	setConfirmDeleteName: 'Demander confirmation avant suppression',
	setConfirmDeleteDesc: 'Affiche une confirmation rapide avant de déplacer la note source à la corbeille.',
	setReleaseNotesName: 'Afficher les nouveautés une fois après mise à jour',
	setReleaseNotesDesc: 'Affiche une synthèse claire des bénéfices et de la prise en main lors d\'une nouvelle version.',
	whatsNewTitle: (v) => `Extract Highlights to Note v${v} — Nouveautés`,
	whatsNewSupportText: 'Ce plugin est gratuit et open source. S\'il vous fait gagner du temps, vous pouvez soutenir son développement :',
	whatsNewSupportBtn: 'Soutenir sur Ko-fi',
	whatsNewFeedback: 'Retours et idées (GitHub)',
	whatsNewBenefits: 'Pourquoi cette mise à jour est utile',
	whatsNewHowTo: 'Comment l\'utiliser tout de suite',
	whatsNewSummary: 'En synthèse dans cette version',
	whatsNewToggle: 'Afficher les nouveautés une fois après les prochaines mises à jour',
	whatsNewClose: 'Compris',
};

export function getStrings(lang: ResolvedLang): Strings {
	return lang === 'fr' ? FR : EN;
}

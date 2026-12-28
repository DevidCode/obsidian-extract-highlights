import { ResolvedLang } from './i18n';

export interface ReleaseNoteContent {
	benefits: string[];
	howTo: string[];
	summary: string[];
}

const NOTES: Record<string, { en: ReleaseNoteContent; fr: ReleaseNoteContent }> = {
	'2.0.0': {
		en: {
			benefits: [
				'Turn long video transcripts, book notes, and articles into clean, structured summaries in 1 click — keeping your section headings and clickable timestamps intact.',
				'Works smoothly with ==highlights==, HTML <mark> tags, and optional **bold** passages (Progressive Summarization), while safely ignoring YAML frontmatter and code blocks.',
				'Preview your extracted highlights before creating the note, switch between bullets, quotes, or paragraphs, or copy straight to your clipboard on desktop and mobile.',
			],
			howTo: [
				'Click the highlighter ribbon icon (or run "Extract highlights to new note") to distill the active note immediately.',
				'Run "Extract highlights with preview & options…" to inspect the live preview, toggle headings/bold/format, or copy directly to your clipboard.',
				'Customize destination folder (auto-created if missing), suffix, output format, and safety confirmation in Settings → Extract Highlights to Note.',
			],
			summary: [
				'Preserves Markdown heading hierarchy only for sections that contain highlights',
				'Supports ==highlights==, HTML <mark> tags, and optional **bold** extraction (ignoring code blocks & frontmatter)',
				'New "Preview & Options" modal and "Copy extracted highlights to clipboard" command',
				'Output format choices (bullet list, blockquotes, clean paragraphs) + option to strip == markers',
				'Auto-detected English / French UI, auto-created destination folders, and delete safety confirmation',
				'Full TypeScript rewrite, automated test suite, and verified Obsidian 2026 GitHub build attestations',
			],
		},
		fr: {
			benefits: [
				'Transformez vos transcriptions vidéo, notes de livres et longs articles en synthèses propres et structurées en 1 clic, en conservant vos titres de sections et liens horodatés.',
				'Compatible avec ==surlignages==, balises HTML <mark> et passages en **gras** en option (Progressive Summarization), tout en ignorant les blocs de code et le frontmatter YAML.',
				'Prévisualisez vos passages extraits avant création, choisissez le format (puces, citations, paragraphes) ou copiez directement dans le presse-papiers sur PC et mobile.',
			],
			howTo: [
				'Cliquez sur l\'icône surligneur du ruban (ou lancez « Extraire les surlignages → nouvelle note ») pour distiller la note active en 1 clic.',
				'Lancez « Extraire les surlignages avec aperçu et options… » pour voir l\'aperçu en direct, ajuster les options ou copier dans le presse-papiers.',
				'Réglez votre dossier de destination (créé automatiquement s\'il n\'existe pas), le suffixe, le format et la confirmation de suppression dans les paramètres.',
			],
			summary: [
				'Conservation intelligente des titres de sections qui contiennent des surlignages',
				'Prise en charge de ==...==, des balises <mark> et du **gras** en option (blocs de code et frontmatter ignorés)',
				'Nouvelle modale « Aperçu et options » et commande « Copier les surlignages dans le presse-papiers »',
				'Choix du format de sortie (puces, citations, paragraphes) + nettoyage des marqueurs == en option',
				'Interface bilingue automatique FR / EN, création auto des dossiers et confirmation avant suppression',
				'Réécriture complète en TypeScript, tests automatisés et attestations GitHub conformes Obsidian 2026',
			],
		},
	},
};

export function getReleaseNote(version: string, lang: ResolvedLang): ReleaseNoteContent | null {
	const entry = NOTES[version] ?? Object.values(NOTES)[0];
	if (!entry) return null;
	return lang === 'fr' ? entry.fr : entry.en;
}

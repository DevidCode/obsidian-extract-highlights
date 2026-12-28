# Extract Highlights to Note

> English first · Version française plus bas -> [aller à la version française](#francais)

Distill long notes, book summaries, articles, and video transcripts into a **clean, structured Markdown note** containing only your highlighted passages — in **1 click** on desktop and mobile.

![Extract Highlights to Note: long transcript with highlights distilled into a structured summary note](docs/demo-extract-highlights.png)

## Why Extract Highlights to Note?

Reading and highlighting a 40-minute YouTube transcript or a long article is only half the work. Finding the key ideas again weeks later means scrolling past walls of text.

**Extract Highlights to Note** distills your active note into a fresh, ready-to-use Markdown summary:

- **Preserves section structure**: keeps only the Markdown headings (`#`, `##`, `###`) that actually contain highlights, skipping empty chapters.
- **Built for video transcripts too**: preserves clickable timestamp links like `[0:54](url)` and copies the source video URL from frontmatter so it survives even if you trash the raw transcript.
- **Progressive Summarization ready**: extracts `==highlights==`, HTML `<mark>...</mark>` tags, and optionally `**bold**` passages — while safely ignoring YAML frontmatter, fenced code blocks, and inline code.
- **Three fast workflows**:
  1. **1-click extract to new note** (ribbon icon or command palette).
  2. **Preview & Options modal** — inspect live output, toggle headings/timestamps/bold/format, then create or copy.
  3. **Copy highlights to clipboard** — instant distillation without creating a file.
- **Flexible output**: choose between **bullet lists (`-`)**, **blockquotes (`>`)**, or **clean paragraphs**, with an option to strip `==` / `<mark>` markers for distraction-free reading.
- **Safe & thoughtful**: auto-creates missing destination folders, avoids overwriting existing files, asks confirmation before trashing the source note, and auto-detects **English / French**.

## Commands

| Command | Action |
|---|---|
| `Extract highlights to new note` | Instant 1-click distillation into a new note (also in the ribbon) |
| `Extract highlights with preview & options…` | Opens a live preview modal to adjust options before creating or copying |
| `Copy extracted highlights to clipboard` | Copies the structured highlights without creating a file |
| `Show What's New (release notes)` | Opens the latest release notes summary |

## Settings

- **Interface language** — Auto (follows Obsidian), English, or Français.
- **Keep section headings** — Keep only headings containing highlights.
- **Keep video timestamps** — Preserve `[0:54](url)` timestamp links on highlighted lines.
- **Include HTML `<mark>` tags** / **Include `**bold**` passages** — Combine standard highlights with Progressive Summarization layers.
- **Remove highlight markers in output** — Strip `==` and `<mark>` wrappers for clean prose.
- **Output format** — Bullet list, Blockquotes, or Clean paragraphs.
- **Destination folder, filename suffix & `type` property** — Customize where and how the distilled note is created (missing folders are created automatically).
- **Move original note to trash + confirmation dialog** — Safely clean up temporary transcripts after distillation.

## Installation

1. Open **Settings -> Community plugins -> Browse**.
2. Search for **Extract Highlights to Note**.
3. Click **Install**, then **Enable**.

Or download `main.js`, `manifest.json`, and `styles.css` from [GitHub Releases](https://github.com/DevidCode/obsidian-extract-highlights/releases).

## Feedback & Support

- Found a bug or have an idea? [Open an issue on GitHub](https://github.com/DevidCode/obsidian-extract-highlights/issues).
- Watch walkthroughs & tech tips on [YouTube (@DevidCode)](https://www.youtube.com/@DevidCode).
- If this plugin saves you time, you can support development on [Ko-fi](https://ko-fi.com/devidcode).

## License

[MIT](LICENSE) © DevidCode

---

<a id="francais"></a>

# Extract Highlights to Note — Français

> La version anglaise est en haut de ce fichier -> [go to English version](#extract-highlights-to-note)

Transformez vos notes longues, transcriptions YouTube, articles et notes de lecture en une **note Markdown propre et structurée** ne contenant que vos passages surlignés — en **1 clic** sur ordinateur comme sur mobile.

## Points forts

- **Structure conservée intelligemment** : seuls les titres Markdown (`#`, `##`, `###`) contenant au moins un surlignage sont repris ; les sections vides disparaissent.
- **Idéal pour les transcriptions vidéo** : conserve les liens horodatés `[0:54](url)` et le lien vidéo source du frontmatter, même si vous mettez ensuite la transcription brute à la corbeille (avec confirmation de sécurité).
- **Compatible Progressive Summarization** : extrait `==surlignages==`, balises HTML `<mark>...</mark>` et, en option, les passages en `**gras**`, tout en ignorant le frontmatter YAML et les blocs de code.
- **3 commandes rapides** : extraction directe en 1 clic, **modale Aperçu et options** en temps réel, ou **copie directe dans le presse-papiers**.
- **Formats au choix** : liste à puces (`-`), citations (`>`) ou paragraphes propres, avec option de nettoyage des `==` et interface bilingue automatique **FR / EN**.

## Soutien

Soutenir le développement sur [Ko-fi](https://ko-fi.com/devidcode) · Vidéos sur [YouTube (@DevidCode)](https://www.youtube.com/@DevidCode) · [Licence MIT](LICENSE) © DevidCode

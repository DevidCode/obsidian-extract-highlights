export type OutputFormat = 'bullets' | 'quotes' | 'paragraphs';

export interface ExtractOptions {
	keepTimestamps: boolean;
	keepHeadings: boolean;
	includeHtmlMark: boolean;
	includeBold: boolean;
	stripHighlightSyntax: boolean;
	outputFormat: OutputFormat;
}

export interface HeadingRef {
	level: number;
	text: string;
}

export interface ExtractedItem {
	text: string;
	headings: HeadingRef[];
}

export interface ExtractResult {
	items: ExtractedItem[];
	count: number;
	sourceUrl: string;
	markdownBody: string;
}

export interface NoteBuildOptions {
	noteType: string;
	titleSuffix: string;
	includeSourceLink: boolean;
	videoLabel: string;
}

const FENCE_RE = /^[ \t]*(`{3,}|~{3,})/;
const HEADING_RE = /^(#{1,6})\s+(.+?)\s*#*\s*$/;
const TIMESTAMP_LINK_RE = /\[(?:\d{1,2}:)?\d{1,2}:\d{2}\]\([^)]+\)/;
const LEADING_LIST_RE = /^(?:[-*+]|\d+[.)])\s+/;

function updateFence(line: string, currentFence: string | null): string | null {
	const match = FENCE_RE.exec(line);
	if (!match) return currentFence;
	const marker = match[1];
	if (currentFence === null) return marker;
	const char = currentFence[0];
	if (marker[0] === char && marker.length >= currentFence.length) {
		const rest = line.slice(match[0].length).trim();
		if (rest === '') return null;
	}
	return currentFence;
}

function splitFrontmatter(content: string): { frontmatter: string; body: string } {
	const match = /^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/.exec(content);
	if (!match) return { frontmatter: '', body: content };
	return { frontmatter: match[1], body: content.slice(match[0].length) };
}

export function extractSourceUrl(frontmatter: string): string {
	if (!frontmatter) return '';
	for (const key of ['url', 'video', 'source_url']) {
		const re = new RegExp(`^${key}:\\s*["']?([^"'\\r\\n]+)["']?\\s*$`, 'im');
		const m = re.exec(frontmatter);
		if (m && /^https?:\/\//i.test(m[1].trim())) {
			return m[1].trim();
		}
	}
	return '';
}

function maskInlineCode(line: string): { masked: string; spans: string[] } {
	const spans: string[] = [];
	const masked = line.replace(/(`+)([^`]+?)\1/g, (full) => {
		const idx = spans.push(full) - 1;
		return `@@CODE_${idx}@@`;
	});
	return { masked, spans };
}

function restoreInlineCode(text: string, spans: string[]): string {
	return text.replace(/@@CODE_(\d+)@@/g, (_, idxStr: string) => {
		const idx = Number(idxStr);
		return spans[idx] ?? '';
	});
}

function stripMarkers(text: string, includeHtmlMark: boolean, includeBold: boolean): string {
	let out = text.replace(/==(.+?)==/g, '$1');
	if (includeHtmlMark) {
		out = out.replace(/<mark\b[^>]*>([\s\S]+?)<\/mark>/gi, '$1');
	}
	if (includeBold) {
		out = out.replace(/\*\*(.+?)\*\*/g, '$1');
	}
	return out;
}

function extractSpansFromLine(
	maskedLine: string,
	opts: Pick<ExtractOptions, 'includeHtmlMark' | 'includeBold'>
): string[] {
	const parts: string[] = ['==(.+?)=='];
	if (opts.includeHtmlMark) parts.push('<mark\\b[^>]*>([\\s\\S]+?)<\\/mark>');
	if (opts.includeBold) parts.push('\\*\\*([^*]+?)\\*\\*');

	const combined = new RegExp(parts.join('|'), 'gi');
	const found: string[] = [];
	let m: RegExpExecArray | null;
	while ((m = combined.exec(maskedLine)) !== null) {
		const captured = m[1] ?? m[2] ?? m[3] ?? '';
		const trimmed = captured.trim();
		if (trimmed) found.push(trimmed);
	}
	return found;
}

function formatLine(text: string, format: OutputFormat): string {
	if (format === 'quotes') {
		return text
			.split('\n')
			.map((l) => `> ${l}`)
			.join('\n');
	}
	if (format === 'paragraphs') return text;
	return `- ${text}`;
}

export function extractHighlights(content: string, opts: ExtractOptions): ExtractResult {
	const { frontmatter, body } = splitFrontmatter(content);
	const sourceUrl = extractSourceUrl(frontmatter);

	const rawLines = body.split(/\r?\n/);
	let fence: string | null = null;
	const headingStack: HeadingRef[] = [];
	const items: ExtractedItem[] = [];

	for (const line of rawLines) {
		const nextFence = updateFence(line, fence);
		if (nextFence !== fence) {
			fence = nextFence;
			continue;
		}
		if (fence !== null) continue;

		const hMatch = HEADING_RE.exec(line);
		if (hMatch) {
			const level = hMatch[1].length;
			const text = hMatch[2].trim();
			while (headingStack.length > 0 && headingStack[headingStack.length - 1].level >= level) {
				headingStack.pop();
			}
			headingStack.push({ level, text });
			continue;
		}

		const { masked, spans } = maskInlineCode(line);
		const matches = extractSpansFromLine(masked, opts);
		if (matches.length === 0) continue;

		const snapshotHeadings = headingStack.map((h) => ({ ...h }));

		if (opts.keepTimestamps && TIMESTAMP_LINK_RE.test(masked)) {
			let cleaned = masked.trim().replace(LEADING_LIST_RE, '');
			if (opts.stripHighlightSyntax) {
				cleaned = stripMarkers(cleaned, opts.includeHtmlMark, opts.includeBold);
			}
			cleaned = restoreInlineCode(cleaned, spans).trim();
			if (cleaned) {
				items.push({ text: cleaned, headings: snapshotHeadings });
			}
		} else {
			for (const rawSpan of matches) {
				let cleaned = restoreInlineCode(rawSpan, spans).trim();
				if (opts.stripHighlightSyntax) {
					cleaned = stripMarkers(cleaned, opts.includeHtmlMark, opts.includeBold).trim();
				}
				if (cleaned) {
					items.push({ text: cleaned, headings: snapshotHeadings });
				}
			}
		}
	}

	const markdownBody = renderMarkdownBody(items, opts);
	return {
		items,
		count: items.length,
		sourceUrl,
		markdownBody,
	};
}

function renderMarkdownBody(items: ExtractedItem[], opts: ExtractOptions): string {
	if (items.length === 0) return '';

	const blocks: string[] = [];
	let emittedHeadings: HeadingRef[] = [];

	for (const item of items) {
		if (opts.keepHeadings) {
			let common = 0;
			while (
				common < emittedHeadings.length &&
				common < item.headings.length &&
				emittedHeadings[common].level === item.headings[common].level &&
				emittedHeadings[common].text === item.headings[common].text
			) {
				common++;
			}
			if (common < item.headings.length) {
				if (blocks.length > 0) blocks.push('');
				for (let i = common; i < item.headings.length; i++) {
					const h = item.headings[i];
					const level = Math.min(6, Math.max(2, h.level + 1));
					blocks.push(`${'#'.repeat(level)} ${h.text}`);
					blocks.push('');
				}
				emittedHeadings = item.headings.slice();
			} else if (item.headings.length < emittedHeadings.length) {
				emittedHeadings = item.headings.slice();
			}
		}

		blocks.push(formatLine(item.text, opts.outputFormat));
		if (opts.outputFormat !== 'bullets') {
			blocks.push('');
		}
	}

	return blocks.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

export function buildDistilledNote(
	baseName: string,
	result: ExtractResult,
	opts: NoteBuildOptions
): string {
	const safeBase = baseName.replace(/"/g, '\\"');
	const suffix = opts.titleSuffix.trim();
	const title = suffix ? `${baseName} ${suffix}` : baseName;

	const lines: string[] = ['---'];
	if (opts.includeSourceLink) {
		lines.push(`source: "[[${safeBase}]]"`);
	}
	if (result.sourceUrl) {
		lines.push(`video: "${result.sourceUrl.replace(/"/g, '\\"')}"`);
	}
	if (opts.noteType.trim()) {
		lines.push(`type: ${opts.noteType.trim()}`);
	}
	lines.push('---', '');
	lines.push(`# ${title}`, '');

	if (result.sourceUrl) {
		lines.push(`[${opts.videoLabel}](${result.sourceUrl})`, '');
	}

	lines.push(result.markdownBody, '');
	return lines.join('\n');
}

export function resolveUniquePath(
	folder: string,
	baseName: string,
	fileSuffix: string,
	exists: (path: string) => boolean
): string {
	const cleanFolder = folder.trim().replace(/^\/+|\/+$/g, '');
	const sep = cleanFolder ? `${cleanFolder}/` : '';
	const suffix = fileSuffix.trim() ? ` ${fileSuffix.trim()}` : ' — Highlights';

	let candidate = `${sep}${baseName}${suffix}.md`;
	let i = 2;
	while (exists(candidate)) {
		candidate = `${sep}${baseName}${suffix} (${i}).md`;
		i++;
	}
	return candidate;
}

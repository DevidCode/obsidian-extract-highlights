import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
	extractHighlights,
	buildDistilledNote,
	resolveUniquePath,
} from '../.epreuves/extractor.mjs';

const BASE_OPTS = {
	keepTimestamps: true,
	keepHeadings: true,
	includeHtmlMark: true,
	includeBold: false,
	stripHighlightSyntax: false,
	outputFormat: 'bullets',
};

test('extracts standard ==highlights== and skips empty headings', () => {
	const md = `---
url: "https://youtu.be/abc123"
---
# Book Notes

## Empty Chapter
Just plain text with no highlight.

## Core Principles
Some context here.
We should ==focus on systems, not goals== every day.

### Deep Dive
Another line with ==first idea== and ==second idea==.
`;
	const res = extractHighlights(md, BASE_OPTS);
	assert.equal(res.count, 3);
	assert.equal(res.sourceUrl, 'https://youtu.be/abc123');
	assert.ok(!res.markdownBody.includes('Empty Chapter'));
	assert.ok(res.markdownBody.includes('### Core Principles'));
	assert.ok(res.markdownBody.includes('#### Deep Dive'));
	assert.ok(res.markdownBody.includes('- focus on systems, not goals'));
	assert.ok(res.markdownBody.includes('- first idea'));
	assert.ok(res.markdownBody.includes('- second idea'));
});

test('ignores YAML frontmatter, fenced code blocks, and inline code', () => {
	const md = `---
title: "==not a highlight=="
---
Inline \`==also ignored==\` and normal text.

\`\`\`js
const x = "==code block ignored==";
\`\`\`

~~~md
<mark>still ignored</mark>
~~~

Real ==kept highlight== here.
`;
	const res = extractHighlights(md, BASE_OPTS);
	assert.equal(res.count, 1);
	assert.equal(res.items[0].text, 'kept highlight');
});

test('supports HTML <mark> tags and optional **bold** passages', () => {
	const md = `Line with <mark class="hl">HTML mark</mark> and **bold takeaway**.`;
	const withoutBold = extractHighlights(md, { ...BASE_OPTS, includeBold: false });
	assert.equal(withoutBold.count, 1);
	assert.equal(withoutBold.items[0].text, 'HTML mark');

	const withBold = extractHighlights(md, { ...BASE_OPTS, includeBold: true });
	assert.equal(withBold.count, 2);
	assert.deepEqual(
		withBold.items.map((i) => i.text),
		['HTML mark', 'bold takeaway']
	);
});

test('preserves YouTube timestamps and optionally strips == markers', () => {
	const md = `- [0:54](https://youtu.be/xyz?t=54) Key insight: ==small habits compound fast== in practice.`;
	const kept = extractHighlights(md, { ...BASE_OPTS, keepTimestamps: true, stripHighlightSyntax: false });
	assert.equal(kept.count, 1);
	assert.equal(
		kept.items[0].text,
		'[0:54](https://youtu.be/xyz?t=54) Key insight: ==small habits compound fast== in practice.'
	);

	const stripped = extractHighlights(md, { ...BASE_OPTS, keepTimestamps: true, stripHighlightSyntax: true });
	assert.equal(
		stripped.items[0].text,
		'[0:54](https://youtu.be/xyz?t=54) Key insight: small habits compound fast in practice.'
	);

	const textOnly = extractHighlights(md, { ...BASE_OPTS, keepTimestamps: false });
	assert.equal(textOnly.items[0].text, 'small habits compound fast');
});

test('formats output as quotes or clean paragraphs', () => {
	const md = `==Alpha==\n==Beta==`;
	const quotes = extractHighlights(md, { ...BASE_OPTS, keepHeadings: false, outputFormat: 'quotes' });
	assert.equal(quotes.markdownBody, '> Alpha\n\n> Beta');

	const paras = extractHighlights(md, { ...BASE_OPTS, keepHeadings: false, outputFormat: 'paragraphs' });
	assert.equal(paras.markdownBody, 'Alpha\n\nBeta');
});

test('builds clean distilled note with source backlink and video URL', () => {
	const md = `---
url: "https://youtu.be/demo99"
---
## Takeaways
==Plain Markdown lasts forever==`;
	const res = extractHighlights(md, BASE_OPTS);
	const note = buildDistilledNote('My Video', res, {
		noteType: 'highlights',
		titleSuffix: '— Highlights',
		includeSourceLink: true,
		videoLabel: 'Watch source video',
	});
	assert.ok(note.includes('source: "[[My Video]]"'));
	assert.ok(note.includes('video: "https://youtu.be/demo99"'));
	assert.ok(note.includes('type: highlights'));
	assert.ok(note.includes('# My Video — Highlights'));
	assert.ok(note.includes('[Watch source video](https://youtu.be/demo99)'));
});

test('resolves unique file paths cleanly when duplicates exist', () => {
	const taken = new Set(['Inbox/Talk — Highlights.md', 'Inbox/Talk — Highlights (2).md']);
	const path = resolveUniquePath('Inbox/', 'Talk', '— Highlights', (p) => taken.has(p));
	assert.equal(path, 'Inbox/Talk — Highlights (3).md');
});

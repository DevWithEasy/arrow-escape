import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { buildLegalPages, markdownToHtml } from './build-legal-pages.mjs';

/**
 * Legal page verification.
 *
 * The policy documents are the contract between the product and the player, so
 * they are checked for three things: the generated pages are not stale, the
 * generated pages actually contain everything the Markdown says, and the pages
 * work offline (no external resource of any kind).
 */

const root = fileURLToPath(new URL('../', import.meta.url));
const read = relative => readFileSync(`${root}${relative}`, 'utf8');

const PAGES = [
  { source: 'PRIVACY.md', output: 'public/privacy.html', title: 'Privacy Policy' },
  { source: 'TERMS.md', output: 'public/terms.html', title: 'Terms of Use' },
];

// ------------------------------------------------------------------ freshness

// Regenerating must produce byte-identical output. `buildLegalPages` only writes
// what changed, so an empty result means every checked-in page already matches
// its Markdown source. A non-empty result means the pages are stale and the
// build was run from a different source.
const before = PAGES.map(page => readFileSync(`${root}${page.output}`, 'utf8'));
const rebuilt = buildLegalPages();
assert.deepEqual(rebuilt, [],
  `stale generated pages (run "npm run build:legal" and commit): ${rebuilt.join(', ')}`);
PAGES.forEach((page, index) => {
  const after = readFileSync(`${root}${page.output}`, 'utf8');
  assert.equal(after, before[index],
    `${page.output} is stale - run "npm run build:legal" and commit the result`);
});

// ------------------------------------------------------------------ structure

for (const page of PAGES) {
  const markdown = read(page.source);
  const html = read(page.output);
  // Strip tags so inline formatting (`code`, **bold**) does not break a
  // text-level comparison against the Markdown source.
  // Whitespace is squashed on both sides: inline formatting splits a cell
  // into several text nodes, and that must not look like a missing string.
  const squash = value => value.replace(/\s+/g, '');
  const htmlText = squash(html.replace(/<[^>]+>/g, ' '));

  // Every Markdown heading survives into the page.
  const headings = [...markdown.matchAll(/^(#{1,6})\s+(.*)$/gm)].map(match => match[2].trim());
  assert.ok(headings.length >= 5, `${page.source} should have a real structure, got ${headings.length} headings`);
  for (const heading of headings) {
    const level = markdown.match(new RegExp(`^(#{1,6})\\s+${heading.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'm'));
    assert.ok(level, `${page.source} is missing the heading "${heading}"`);
    const tag = `h${level[1].length}`;
    assert.ok(html.includes(`<${tag}>`), `${page.output} has no <${tag}> element at all`);
    // The heading text may have inline formatting stripped, so compare the
    // plain-text form.
    const plain = squash(heading.replace(/[`*]/g, ''));
    assert.ok(htmlText.includes(plain),
      `${page.output} is missing the heading "${heading}"`);
  }

  // Every table row survives.
  const rows = [...markdown.matchAll(/^\|(.+)\|$/gm)]
    .map(match => match[1])
    .filter(row => !/^[\s:|-]+$/.test(row));
  for (const row of rows) {
    const cells = row.split('|').map(cell => cell.trim()).filter(Boolean);
    for (const cell of cells) {
      const plain = squash(cell.replace(/[`*]/g, ''));
      if (!plain) continue;
      assert.ok(htmlText.includes(plain),
        `${page.output} is missing the table cell "${cell}"`);
    }
  }

  // The document title and a way back to the game.
  assert.ok(html.includes(`<title>${page.title} — Arrow Escape</title>`), `${page.output} has the wrong title`);
  // Relative, not origin-root: the app is served from a subpath on GitHub
  // Pages, where an absolute "/" link would leave the deployment.
  assert.match(html, /<a class="legal-back" href="\.\/">/, `${page.output} must link back to the game`);
  assert.match(html, /<meta name="viewport"/, `${page.output} must be mobile-viewport aware`);
  assert.match(html, /<html lang="en">/, `${page.output} must declare its language`);

  // Balanced structural tags: a converter bug shows up here rather than as a
  // broken page in production.
  for (const tag of ['html', 'head', 'body', 'main', 'table', 'thead', 'tbody', 'tr', 'ul', 'ol', 'footer']) {
    const open = (html.match(new RegExp(`<${tag}[ >]`, 'g')) || []).length;
    const close = (html.match(new RegExp(`</${tag}>`, 'g')) || []).length;
    assert.equal(open, close, `${page.output} has unbalanced <${tag}> (${open} open, ${close} close)`);
  }
}

// ---------------------------------------------------------------- offline

// The legal pages ship inside the PWA, so they must not fetch anything.
for (const page of PAGES) {
  const html = read(page.output);
  assert.doesNotMatch(html, /<script/i, `${page.output} must not include a script`);
  assert.doesNotMatch(html, /<link[^>]+href="https?:/i, `${page.output} must not load an external stylesheet`);
  assert.doesNotMatch(html, /<img[^>]+src="https?:/i, `${page.output} must not load an external image`);
  // The only absolute URLs allowed are links the player may choose to follow.
  const externalLinks = [...html.matchAll(/href="(https?:\/\/[^"]+)"/g)].map(match => match[1]);
  for (const href of externalLinks) {
    assert.match(href, /^https:\/\//, `${page.output} links to an insecure URL: ${href}`);
  }
  // Every external link opens in a new tab with a safe rel.
  const newTabs = [...html.matchAll(/<a [^>]*target="_blank"[^>]*>/g)];
  for (const anchor of newTabs) {
    assert.match(anchor[0], /rel="noopener noreferrer"/, `${page.output} has an unsafe target="_blank" link`);
  }
}

// The stylesheet is local and referenced.
assert.ok(existsSync(`${root}public/legal.css`), 'public/legal.css must exist');
for (const page of PAGES) {
  assert.match(read(page.output), /<link rel="stylesheet" href="legal\.css" \/>/,
    `${page.output} must reference the local stylesheet relatively`);
}
const css = read('public/legal.css');
assert.doesNotMatch(css, /@import\s+url\(\s*['"]?https?:/, 'legal.css must not import an external stylesheet');
assert.doesNotMatch(css, /url\(\s*['"]?https?:/, 'legal.css must not fetch an external resource');
assert.match(css, /font-family:[^;]*system-ui/, 'legal.css should prefer system fonts so no font is downloaded');

// ------------------------------------------------------- reachable from app

// A policy nobody can find is not published. Settings must link both pages.
const settings = read('src/components/SettingsPanel.jsx');
assert.match(settings, /href="privacy\.html"/, 'Settings must link to the privacy policy');
assert.match(settings, /href="terms\.html"/, 'Settings must link to the terms');
assert.match(settings, /t\(locale, 'settings\.privacyPolicy'\)/, 'the privacy link must be localised');
assert.match(settings, /t\(locale, 'settings\.terms'\)/, 'the terms link must be localised');

// And the app shell must not be the only entry point: the pages are static, so
// they are reachable even when the bundle fails to load.
const html = read('index.html');
assert.match(html, /rel="canonical"/, 'index.html must declare a canonical URL');

// ------------------------------------------------------------------- builder

// The converter itself is exercised on a document with every construct, so a
// future edit to the Markdown subset is caught here rather than in production.
const sample = markdownToHtml([
  '# Title',
  '',
  'A paragraph with **bold**, `code` and a [link](https://example.com).',
  '',
  '## Section',
  '',
  '- one',
  '- two',
  '',
  '1. first',
  '2. second',
  '',
  '| A | B |',
  '|---|---|',
  '| 1 | 2 |',
  '',
  '---',
].join('\n'));
assert.match(sample, /<h1>Title<\/h1>/);
assert.match(sample, /<h2>Section<\/h2>/);
assert.match(sample, /<strong>bold<\/strong>/);
assert.match(sample, /<code>code<\/code>/);
assert.match(sample, /<a href="https:\/\/example\.com" target="_blank" rel="noopener noreferrer">link<\/a>/);
assert.match(sample, /<ul>\s*<li>one<\/li>\s*<li>two<\/li>\s*<\/ul>/);
assert.match(sample, /<ol>\s*<li>first<\/li>\s*<li>second<\/li>\s*<\/ol>/);
assert.match(sample, /<th>A<\/th>/);
assert.match(sample, /<td>2<\/td>/);
assert.match(sample, /<hr \/>/);

// HTML in the Markdown is escaped, never passed through as markup.
const hostile = markdownToHtml('A <script>alert(1)</script> paragraph.');
assert.match(hostile, /&lt;script&gt;/);
assert.doesNotMatch(hostile, /<script/i);

console.log(`Verified ${PAGES.length} generated legal pages: freshness, structure, offline safety and app reachability.`);

import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/**
 * Legal page generator.
 *
 * `PRIVACY.md` and `TERMS.md` are the single source of truth. This script
 * renders them into standalone HTML pages that ship with the PWA, so the
 * policy is readable offline and there is no second copy to keep in sync.
 *
 * The converter handles exactly the Markdown subset those two documents use:
 * headings, paragraphs, bullet and numbered lists, tables, horizontal rules,
 * bold, inline code and links. Anything else is passed through as text, which
 * is why `verify-legal-pages.mjs` asserts the rendered output still contains
 * every heading and table row from the source.
 */

const escapeHtml = text => text
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

function inline(text) {
  let out = escapeHtml(text);
  // Inline code first, so its contents are not further processed.
  out = out.replace(/`([^`]+)`/g, (_, code) => `<code>${code}</code>`);
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  out = out.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, href) => {
    const external = /^https?:\/\//.test(href);
    const attrs = external ? ' target="_blank" rel="noopener noreferrer"' : '';
    return `<a href="${href}"${attrs}>${label}</a>`;
  });
  return out;
}

function splitRow(line) {
  return line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(cell => cell.trim());
}

export function markdownToHtml(markdown) {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const out = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) { i += 1; continue; }

    if (/^---+$/.test(trimmed)) { out.push('<hr />'); i += 1; continue; }

    const heading = trimmed.match(/^(#{1,6})\s+(.*)$/);
    if (heading) {
      const level = heading[1].length;
      out.push(`<h${level}>${inline(heading[2])}</h${level}>`);
      i += 1;
      continue;
    }

    // Table: a header row followed by a separator row.
    if (trimmed.startsWith('|') && i + 1 < lines.length && /^\|[\s:|-]+\|$/.test(lines[i + 1].trim())) {
      const header = splitRow(trimmed);
      i += 2;
      const body = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        body.push(splitRow(lines[i].trim()));
        i += 1;
      }
      const head = header.map(cell => `<th>${inline(cell)}</th>`).join('');
      const rows = body
        .map(cells => `<tr>${cells.map(cell => `<td>${inline(cell)}</td>`).join('')}</tr>`)
        .join('\n');
      out.push(`<table>\n<thead><tr>${head}</tr></thead>\n<tbody>\n${rows}\n</tbody>\n</table>`);
      continue;
    }

    // Unordered list.
    if (/^[-*]\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, ''));
        i += 1;
      }
      out.push(`<ul>\n${items.map(item => `<li>${inline(item)}</li>`).join('\n')}\n</ul>`);
      continue;
    }

    // Ordered list.
    if (/^\d+\.\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i += 1;
      }
      out.push(`<ol>\n${items.map(item => `<li>${inline(item)}</li>`).join('\n')}\n</ol>`);
      continue;
    }

    // Paragraph: consume consecutive non-blank, non-structural lines.
    const paragraph = [trimmed];
    i += 1;
    while (i < lines.length) {
      const next = lines[i].trim();
      if (!next || /^#{1,6}\s/.test(next) || /^[-*]\s/.test(next) || /^\d+\.\s/.test(next)
          || /^---+$/.test(next) || next.startsWith('|')) break;
      paragraph.push(next);
      i += 1;
    }
    out.push(`<p>${inline(paragraph.join(' '))}</p>`);
  }

  return out.join('\n');
}

const TEMPLATE = (title, body, description) => `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
<meta name="theme-color" content="#4338ca" />
<meta name="robots" content="index, follow" />
<title>${escapeHtml(title)} — Arrow Escape</title>
<meta name="description" content="${escapeHtml(description)}" />
<link rel="icon" type="image/svg+xml" href="icons/icon.svg" />
<link rel="stylesheet" href="legal.css" />
</head>
<body>
<main class="legal">
<a class="legal-back" href="./">← Back to Arrow Escape</a>
${body}
<footer class="legal-footer">
<p>This page is generated from the repository's Markdown source, so it always
matches the code. Source: <a href="https://github.com/DevWithEasy/arrow-escape">DevWithEasy/arrow-escape</a>.</p>
</footer>
</main>
</body>
</html>
`;

const CSS = `:root {
  --ink: #0f172a;
  --ink-muted: #475569;
  --surface: #ffffff;
  --canvas: #f8fafc;
  --line: #e2e8f0;
  --accent: #4338ca;
}
* { box-sizing: border-box; }
body {
  margin: 0;
  background: var(--canvas);
  color: var(--ink);
  font-family: ui-rounded, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  font-size: 16px;
  line-height: 1.6;
  -webkit-font-smoothing: antialiased;
}
.legal {
  max-width: 46rem;
  margin: 0 auto;
  padding: 2rem 1.25rem 4rem;
}
.legal-back {
  display: inline-block;
  margin-bottom: 1.5rem;
  color: var(--accent);
  font-weight: 700;
  text-decoration: none;
}
.legal-back:hover { text-decoration: underline; }
.legal h1 { font-size: 2rem; line-height: 1.2; margin: 0 0 0.5rem; }
.legal h2 { font-size: 1.35rem; margin: 2.25rem 0 0.75rem; }
.legal h3 { font-size: 1.1rem; margin: 1.75rem 0 0.5rem; }
.legal p { margin: 0 0 1rem; color: var(--ink-muted); }
.legal ul, .legal ol { margin: 0 0 1rem; padding-left: 1.5rem; color: var(--ink-muted); }
.legal li { margin-bottom: 0.35rem; }
.legal strong { color: var(--ink); }
.legal a { color: var(--accent); }
.legal code {
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 4px;
  padding: 0.1em 0.35em;
  font-size: 0.9em;
}
.legal table {
  width: 100%;
  border-collapse: collapse;
  margin: 0 0 1.5rem;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 8px;
  overflow: hidden;
  font-size: 0.95rem;
}
.legal th, .legal td {
  text-align: left;
  padding: 0.6rem 0.75rem;
  border-bottom: 1px solid var(--line);
  vertical-align: top;
}
.legal th { background: #eef2ff; color: var(--ink); font-weight: 700; }
.legal tr:last-child td { border-bottom: none; }
.legal hr { border: none; border-top: 1px solid var(--line); margin: 2.5rem 0; }
.legal-footer {
  margin-top: 3rem;
  padding-top: 1.5rem;
  border-top: 1px solid var(--line);
  font-size: 0.85rem;
}
.legal-footer p { margin: 0; }
`;

const PAGES = [
  { source: 'PRIVACY.md', output: 'privacy.html', title: 'Privacy Policy',
    description: 'What Arrow Escape collects, what it never collects, and how consent works.' },
  { source: 'TERMS.md', output: 'terms.html', title: 'Terms of Use',
    description: 'The terms that govern use of the Arrow Escape game.' },
];

/**
 * Write a file only when its content actually changed.
 *
 * The generated pages live in `public/`, which the Vite dev server watches and
 * turns into a full page reload on any change. `npm run build` regenerates them
 * on every run, so an unconditional write reloaded the browser repeatedly -
 * including mid-HMR, which mixed two module graphs and produced a duplicate
 * React instance. An idempotent write keeps `npm run build` silent.
 */
function writeIfChanged(path, content) {
  if (existsSync(path) && readFileSync(path, 'utf8') === content) return false;
  writeFileSync(path, content, 'utf8');
  return true;
}

export function buildLegalPages(root = fileURLToPath(new URL('../', import.meta.url))) {
  const publicDir = `${root}public`;
  mkdirSync(publicDir, { recursive: true });
  const written = [];
  for (const page of PAGES) {
    const markdown = readFileSync(`${root}${page.source}`, 'utf8');
    const html = TEMPLATE(page.title, markdownToHtml(markdown), page.description);
    if (writeIfChanged(`${publicDir}/${page.output}`, html)) written.push(page.output);
  }
  if (writeIfChanged(`${publicDir}/legal.css`, CSS)) written.push('legal.css');
  return written;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const written = buildLegalPages();
  console.log(`Built legal pages: ${written.join(', ')}`);
}

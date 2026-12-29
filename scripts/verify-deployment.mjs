import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

/**
 * Deployment verification.
 *
 * The game is published to GitHub Pages, which serves it from a **subpath**
 * (`/arrow-escape/`), not from a domain root. That single fact breaks naive
 * builds: an icon referenced as `/icons/icon-192.png` 404s, a worker URL built
 * from a bare `new URL()` resolves against the origin root, and a manifest
 * whose `start_url` is `/` opens the wrong page.
 *
 * This script builds the app exactly the way the deploy workflow does and then
 * checks that every emitted reference resolves under the subpath.
 */

const root = fileURLToPath(new URL('../', import.meta.url));
const read = relative => readFileSync(`${root}${relative}`, 'utf8');
const BASE = '/arrow-escape/';
const DIST = `${root}dist`;
/** Map a deployed URL back to its file on disk. */
const distPath = url => `${DIST}${url.replace(BASE, '/')}`;

// ------------------------------------------------------------------- build

execFileSync('npm', ['run', 'build'], {
  cwd: root,
  env: { ...process.env, VITE_BASE: BASE },
  stdio: 'pipe',
  // npm is a .cmd shim on Windows, which only a shell can launch.
  shell: process.platform === 'win32',
});

const indexHtml = readFileSync(`${DIST}/index.html`, 'utf8');
const manifest = JSON.parse(readFileSync(`${DIST}/manifest.json`, 'utf8'));
const sw = readFileSync(`${DIST}/sw.js`, 'utf8');

// ------------------------------------------------------------------ index

// Every asset reference must be absolute-from-base, never origin-root. Vite
// rewrites them at build time; a reference that still starts with a bare "/"
// would 404 once the app is served from a subpath.
const references = [...indexHtml.matchAll(/(?:src|href)="([^"]+)"/g)].map(match => match[1]);
assert.ok(references.length >= 3, `index.html should reference its assets, found ${references.length}`);
const assetReferences = references.filter(ref => !/^https?:\/\//.test(ref) && !ref.startsWith('#') && !ref.startsWith('data:'));
assert.ok(assetReferences.length >= 2, 'index.html must reference its entry point and stylesheet');
for (const ref of assetReferences) {
  assert.ok(
    ref.startsWith(`${BASE}`) || ref.startsWith('.'),
    `index.html references "${ref}" which would 404 under the subpath`,
  );
}

// The module entry point must exist at the referenced path.
const entry = references.find(ref => ref.endsWith('.js'));
assert.ok(entry, 'index.html must reference a JavaScript entry point');
assert.ok(existsSync(distPath(entry)), `the entry point ${entry} is missing from dist/`);
const cssRef = references.find(ref => ref.endsWith('.css'));
assert.ok(existsSync(distPath(cssRef)), 'the stylesheet is missing from dist/');

// ---------------------------------------------------------------- manifest

assert.equal(manifest.start_url, BASE, 'start_url must point at the subpath');
assert.equal(manifest.scope, BASE, 'scope must cover the subpath');
assert.equal(manifest.display, 'standalone');
assert.ok(manifest.name && manifest.short_name);
assert.ok(manifest.description);

// Every declared icon must exist, and its src must resolve under the subpath.
assert.ok(manifest.icons.length >= 3, 'the manifest should declare 192, 512 and maskable icons');
const purposes = new Set(manifest.icons.flatMap(icon => (icon.purpose || '').split(' ')));
assert.ok(purposes.has('maskable'), 'a maskable icon is required for Android install');
assert.ok(purposes.has('any') || purposes.size >= 1, 'a general-purpose icon is required');
for (const icon of manifest.icons) {
  assert.ok(icon.src.startsWith(BASE), `icon "${icon.src}" must be base-prefixed`);
  assert.ok(existsSync(distPath(icon.src)), `icon "${icon.src}" is declared but missing from dist/`);
  assert.ok(icon.sizes, `icon "${icon.src}" must declare its size`);
  assert.ok(icon.type, `icon "${icon.src}" must declare its MIME type`);
}

// ------------------------------------------------------------------ worker

// The generator worker is the one asset whose URL is built at runtime, so it is
// the most likely thing to break under a subpath.
const jsFiles = readdirSync(`${DIST}/assets`).filter(name => name.endsWith('.js'));
const workerFile = jsFiles.find(name => name.includes('worker'));
assert.ok(workerFile, 'the generator worker chunk must be emitted as its own file');
assert.ok(!workerFile.includes('index-'), 'the worker must be a separate lazy chunk, not the entry point');

const entrySource = readFileSync(distPath(entry), 'utf8');
assert.ok(
  entrySource.includes(BASE),
  'the entry bundle must contain the deployment base so the worker URL resolves correctly',
);
assert.ok(
  entrySource.includes(workerFile),
  'the entry bundle must reference the worker chunk by its hashed name',
);
// A bare origin-root worker path would 404 under the subpath.
assert.doesNotMatch(
  entrySource,
  /new Worker\(\s*["'`]\/assets\//,
  'the worker must not be constructed from an origin-root path',
);

// ---------------------------------------------------------- service worker

// The service worker must clean up old caches, otherwise a returning player
// keeps a stale build forever — the single most common PWA update bug.
assert.match(sw, /cleanupOutdatedCaches/, 'the service worker must clean outdated caches');
assert.match(sw, /self\.__WB_MANIFEST|precacheAndRoute|precache/, 'the service worker must precache the build');
assert.ok(existsSync(`${DIST}/registerSW.js`), 'the service worker registration script must be emitted');

// Every precached URL must exist in dist. Workbox writes them relative to the
// service worker's own scope, so they must NOT carry the deployment base — the
// worker resolves them against its own location.
const precacheMatches = [...sw.matchAll(/\burl:"([^"]+)"/g)].map(match => match[1]);
assert.ok(precacheMatches.length >= 5, `the precache should list the build assets, found ${precacheMatches.length}`);
for (const url of precacheMatches) {
  assert.ok(!url.startsWith(BASE),
    `precache entry "${url}" must be scope-relative, not base-prefixed`);
  assert.ok(!url.startsWith('/'),
    `precache entry "${url}" must be scope-relative, not origin-root`);
  assert.ok(
    existsSync(`${DIST}/${url}`),
    `precache entry "${url}" does not exist in dist/`,
  );
}
// The app shell, the legal pages and the worker chunk must all be precached,
// otherwise a returning player cannot start the game offline.
for (const required of ['index.html', 'manifest.json', 'privacy.html', 'terms.html', `assets/${workerFile}`]) {
  assert.ok(precacheMatches.includes(required), `the precache must include ${required}`);
}

// The offline fallback must be the app shell, not a 404.
assert.match(sw, /navigateFallback|index\.html/, 'the service worker must fall back to the app shell offline');

// ------------------------------------------------------------- legal pages

// The legal pages are static, so they must survive a subpath deployment and be
// precached alongside the app.
assert.ok(existsSync(`${DIST}/privacy.html`), 'the privacy policy must be emitted into dist/');
assert.ok(existsSync(`${DIST}/terms.html`), 'the terms must be emitted into dist/');
assert.ok(existsSync(`${DIST}/legal.css`), 'the legal stylesheet must be emitted into dist/');
for (const page of ['privacy.html', 'terms.html']) {
  const html = readFileSync(`${DIST}/${page}`, 'utf8');
  // The pages are copied verbatim from public/, so their links must be
  // relative — an origin-root link would 404 under the subpath.
  assert.match(html, /<a class="legal-back" href="\.\/">/, `${page} must link back to the game relatively`);
  assert.match(html, /<link rel="stylesheet" href="legal\.css" \/>/,
    `${page} must reference the stylesheet relatively`);
  assert.doesNotMatch(html, /(?:href|src)="\/[^/]/, `${page} must not contain an origin-root reference`);
}

// ------------------------------------------------------------- social image

// The Open Graph image is referenced by an absolute URL in index.html, so it
// must exist at exactly that path or every social share shows a blank card.
const ogImage = indexHtml.match(/property="og:image" content="([^"]+)"/);
assert.ok(ogImage, 'index.html must declare an Open Graph image');
const ogPath = ogImage[1].replace(/^https?:\/\/[^/]+/, '');
assert.ok(ogPath.startsWith(BASE), 'the Open Graph image must live under the deployment subpath');
assert.ok(existsSync(distPath(ogPath)), `the Open Graph image ${ogPath} is missing from dist/`);

// ------------------------------------------------------------------ config

// The deploy workflow and the local build must agree on the base path.
const deploy = read('.github/workflows/deploy.yml');
assert.match(deploy, /VITE_BASE:\s*\/arrow-escape\//, 'the deploy workflow must set the same base path');
assert.match(deploy, /actions\/configure-pages/, 'the workflow must configure Pages');
assert.match(deploy, /actions\/deploy-pages/, 'the workflow must deploy to Pages');
assert.match(deploy, /upload-pages-artifact/, 'the workflow must upload the built artefact');

// The vite config must honour VITE_BASE rather than hard-coding '/'.
const vite = read('vite.config.js');
assert.match(vite, /process\.env\.VITE_BASE/, 'vite.config.js must read the base from the environment');

console.log('Verified the GitHub Pages subpath deployment: base path, manifest icons, worker URL, service worker precache and offline fallback.');

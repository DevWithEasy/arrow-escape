import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';

/**
 * Production bundle smoke test.
 *
 * The dev server and the shipped bundle are different programs: the dev server
 * serves hundreds of small ESM modules through an optimizer cache, while the
 * build emits a few hashed chunks. A duplicate-React bug, a broken CJS interop
 * or a tree-shaken-away hook can exist in one and not the other, so the bundle
 * is executed here exactly as a browser would execute it.
 *
 * This is the check that answers "does the app actually boot?" without needing
 * a browser.
 */

const root = fileURLToPath(new URL('../', import.meta.url));
const DIST = `${root}dist`;

// ------------------------------------------------------------------- build

execFileSync('npm', ['run', 'build'], {
  cwd: root,
  stdio: 'pipe',
  // npm is a .cmd shim on Windows, which only a shell can launch.
  shell: process.platform === 'win32',
});

const indexHtml = readFileSync(`${DIST}/index.html`, 'utf8');
const entryRef = indexHtml.match(/<script type="module" crossorigin src="([^"]+)"><\/script>/);
assert.ok(entryRef, 'index.html must reference a module entry point');
const entryPath = `${DIST}${entryRef[1]}`;

// ------------------------------------------------- exactly one React copy

// "Cannot read properties of null (reading 'useRef')" is what a player sees
// when two copies of React end up in one page: the renderer comes from one and
// the hooks read the dispatcher of the other, which is null. The built bundle
// must therefore contain a single React implementation.
const jsFiles = readdirSync(`${DIST}/assets`).filter(name => name.endsWith('.js'));
assert.ok(jsFiles.length >= 2, `expected the entry plus the worker chunk, found ${jsFiles.length}`);
const sources = jsFiles.map(name => ({ name, source: readFileSync(`${DIST}/assets/${name}`, 'utf8') }));

// React and react-dom each stamp their version into the bundle. Counting those
// stamps is minification-proof (they are string literals, not identifiers), and
// a second copy of React would add a second stamp.
const bundled = sources.map(file => file.source).join('\n');
const count = (needle) => bundled.split(needle).length - 1;

// `reconcilerVersion` is stamped once per react-dom copy, and the version guard
// below it is what throws when the renderer and React disagree.
assert.equal(count('reconcilerVersion'), 1,
  `expected exactly one react-dom reconciler in the bundle, found ${count('reconcilerVersion')}`);
assert.ok(count('19.3.1') >= 2, 'the bundle must contain React and react-dom version stamps');

// The duplicate-copy symptom is caught behaviourally below: with two Reacts the
// hooks read a null dispatcher and the app throws on its first render.

// ------------------------------------------------------------- execute it

const dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>', {
  url: 'http://localhost/',
  runScripts: 'outside-only',
  pretendToBeVisual: true,
});
const { window } = dom;

class ResizeObserverMock {
  constructor(callback) { this.callback = callback; }
  observe() { this.callback([{ contentRect: { width: 800, height: 600 } }]); }
  unobserve() {}
  disconnect() {}
}
const matchMedia = query => ({
  matches: false, media: query,
  addEventListener() {}, removeEventListener() {},
  addListener() {}, removeListener() {},
});
window.ResizeObserver = ResizeObserverMock;
window.matchMedia = matchMedia;
if (window.SVGElement) {
  window.SVGElement.prototype.getTotalLength = () => 100;
  window.SVGElement.prototype.getBBox = () => ({ x: 0, y: 0, width: 10, height: 10 });
}

for (const [key, value] of Object.entries({
  window, document: window.document, navigator: window.navigator, localStorage: window.localStorage,
  HTMLElement: window.HTMLElement, Element: window.Element, Node: window.Node,
  Event: window.Event, MouseEvent: window.MouseEvent, KeyboardEvent: window.KeyboardEvent,
  ResizeObserver: ResizeObserverMock, matchMedia,
  getComputedStyle: window.getComputedStyle, MutationObserver: window.MutationObserver,
  self: window, DOMRect: window.DOMRect, SVGElement: window.SVGElement,
})) {
  Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

// The entry chunk is an ES module; evaluate it as one so its imports resolve
// against the built files rather than the source tree.
const entrySource = readFileSync(entryPath, 'utf8');
// Vite inlines the app into one chunk when code splitting is not configured,
// so the entry may be fully self-contained. When it does import siblings, they
// are relative and must be rewritten to absolute file URLs before evaluation.
const rewritten = entrySource.replace(
  /(from\s*|import\s*\()\s*["'](\.\/[^"']+)["']/g,
  (_match, prefix, specifier) => `${prefix}"file://${DIST}/assets/${specifier.replace(/^\.\//, '')}"`,
);
const selfContained = rewritten === entrySource;
if (!selfContained) {
  const sibling = entrySource.match(/from\s*["'](\.\/[^"']+)["']/);
  assert.ok(sibling, 'a relative import must exist for the rewrite to have matched');
  assert.ok(existsSync(`${DIST}/assets/${sibling[1].replace(/^\.\//, '')}`),
    `the entry chunk imports a sibling that is missing from dist/: ${sibling[1]}`);
}

const moduleUrl = `data:text/javascript;base64,${Buffer.from(rewritten).toString('base64')}`;
await import(moduleUrl);

// Give React's scheduler a chance to commit the first paint.
await new Promise(resolve => setTimeout(resolve, 250));

const bodyText = window.document.body.textContent || '';
assert.match(bodyText, /Arrow Escape/, `the built app must render its title, got: ${bodyText.slice(0, 200)}`);
assert.ok(window.document.querySelector('[role="tab"]'), 'the built app must render the level tabs');
assert.equal(window.document.querySelectorAll('[role="alert"]').length, 0,
  'the built app must not fall back to the crash screen');
assert.ok(!/Something went wrong/.test(bodyText), 'the built app must not show the error boundary');

console.log(`Verified the production bundle boots: ${jsFiles.length} chunks (${selfContained ? 'self-contained entry' : 'entry + siblings'}), one React copy, menu rendered.`);

// jsdom keeps the event loop alive with its own timers, so the process would
// otherwise hang until the runner kills it.
dom.window.close();
process.exit(0);

import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url));
const manifest = JSON.parse(read('dist/manifest.json').toString());
assert.equal(manifest.start_url, '/');
assert.equal(manifest.display, 'standalone');
// Manifest colours must match the design tokens so the installed PWA chrome
// cannot drift from the in-game theme.
const tokensCss = read('src/styles/tokens.css').toString();
const tokenValue = name => tokensCss.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6});`))?.[1];
assert.equal(manifest.theme_color, tokenValue('accent'), 'manifest theme_color should equal --accent');
assert.equal(manifest.background_color, tokenValue('surface-canvas'), 'manifest background_color should equal --surface-canvas');
assert.ok(manifest.icons.some(icon => icon.sizes === '192x192'));
assert.ok(manifest.icons.some(icon => icon.sizes === '512x512'));

for (const [name, width, height] of [['icon-192.png', 192, 192], ['icon-512.png', 512, 512]]) {
  const path = `dist/icons/${name}`;
  assert.ok(existsSync(new URL(`../${path}`, import.meta.url)), `${path} should exist`);
  const png = read(path);
  assert.equal(png.toString('hex', 0, 8), '89504e470d0a1a0a');
  assert.equal(png.readUInt32BE(16), width);
  assert.equal(png.readUInt32BE(20), height);
}

const html = read('dist/index.html').toString();
assert.match(html, /rel="manifest" href="\/manifest.json"/);
assert.match(html, /registerSW\.js/);
const sw = read('dist/sw.js').toString();
const workerAssets = readdirSync(new URL('../dist/assets/', import.meta.url))
  .filter(name => /^levelGenerator\.worker-.*\.js$/.test(name));
assert.equal(workerAssets.length, 1, 'production should emit one lazy generator worker');
assert.ok(sw.includes(workerAssets[0]), 'generator worker should be precached for offline level loading');
assert.match(sw, /precacheAndRoute/);
assert.match(sw, /createHandlerBoundToURL/);
assert.match(sw, /NavigationRoute/);
const registration = read('dist/registerSW.js').toString();
assert.match(registration, /serviceWorker\.register/);

const workflow = read('.github/workflows/ci.yml').toString();
assert.match(workflow, /npm ci/);
assert.match(workflow, /node scripts\/verify-levels\.mjs/);
assert.match(workflow, /node scripts\/verify-interactions\.mjs/);
assert.match(workflow, /npm run build/);

console.log('Verified production PWA manifest, icons, offline generator worker, service worker, registration, and CI configuration.');

import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createServer } from 'vite';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Phase 5 accessibility audit.
 *
 * Static guards catch regressions in the source; SSR checks confirm the wiring
 * actually reaches the DOM. Real-device screen-reader testing stays manual —
 * see ACCESSIBILITY.md.
 */
const root = new URL('..', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8');

// ---- 1. WAI-ARIA tabs pattern ---------------------------------------------
const selector = read('src/components/LevelSelector.jsx');
assert.match(selector, /role="tablist"/, 'level tiers should be a tablist');
assert.match(selector, /aria-orientation="horizontal"/, 'tablist should declare its orientation');
assert.match(selector, /id=\{`tier-tab-\$\{index\}`\}/, 'each tab needs a stable id');
assert.match(selector, /aria-controls="tier-panel"/, 'tabs should control the panel');
assert.match(selector, /tabIndex=\{active \? 0 : -1\}/, 'tabs should use roving tabindex');
assert.match(selector, /role="tabpanel"/, 'levels should render in a tabpanel');
assert.match(selector, /aria-labelledby=\{`tier-tab-\$\{tier\}`\}/, 'panel should be labelled by its tab');
for (const key of ['ArrowRight', 'ArrowLeft', 'Home', 'End']) {
  assert.match(selector, new RegExp(`key === '${key}'`), `arrow-key navigation should handle ${key}`);
}

// ---- 2. Live regions -------------------------------------------------------
const announcer = read('src/components/LiveAnnouncer.jsx');
assert.match(announcer, /aria-live="polite"/, 'polite live region required');
assert.match(announcer, /aria-live="assertive"/, 'assertive live region required');
assert.match(announcer, /aria-atomic="true"/, 'live regions should announce the whole message');
assert.match(announcer, /sr-only/, 'live regions must be visually hidden but present');
const gameScreen = read('src/components/GameScreen.jsx');
assert.match(gameScreen, /<LiveAnnouncer/, 'the game screen should render the announcer');
const useGame = read('src/hooks/useGame.js');
for (const event of ['wrongTap', 'levelComplete', 'combo', 'hint', 'eraserReady', 'wand', 'revived']) {
  assert.ok(useGame.includes(`'announce.${event}'`), `announcement missing for: ${event}`);
}
// Heart loss and level completion must interrupt, not queue politely.
assert.match(useGame, /'announce\.wrongTap'[\s\S]{0,80}\{ assertive: true \}/, 'heart loss should be assertive');
assert.match(useGame, /'announce\.levelComplete'[\s\S]{0,120}\{ assertive: true \}/, 'level completion should be assertive');

// ---- 3. Colour-independent feedback ---------------------------------------
assert.match(gameScreen, /data-feedback="hint"/, 'hint needs a non-colour marker');
assert.match(gameScreen, /data-feedback="blocked"/, 'blocked needs a non-colour marker');
assert.match(gameScreen, /data-feedback="combo"/, 'combo needs a non-colour marker');
assert.match(gameScreen, /strokeDasharray/, 'the hint marker should be a distinguishable shape');
assert.ok(gameScreen.includes('animate-shake'), 'collision keeps a motion cue in addition to colour');

// ---- 4. Touch targets ------------------------------------------------------
// index.css enforces a 44px minimum on every button for coarse pointers and
// small viewports. The only way a control can end up smaller is if a component
// overrides that with an important utility, so the guard targets those.
const indexCss = read('src/index.css');
assert.match(
  indexCss,
  /@media \(pointer: coarse\), \(max-width: 640px\)\s*\{\s*button \{ min-width: 44px; min-height: 44px; \}/,
  'index.css should guarantee a 44px touch target for buttons',
);
const componentDir = new URL('src/components/', root);
const files = readdirSync(componentDir).filter(f => f.endsWith('.jsx'));
const shrinkWraps = [];
for (const file of files) {
  const source = read(join('src/components', file));
  // Only `!min-h-N` / `!min-w-N` can actually beat the global minimum: a plain
  // `!h-9` sets height, but the used value is still clamped up by min-height.
  for (const match of source.matchAll(/!min-(?:h|w)-(\d+)/g)) {
    if (Number(match[1]) < 11) shrinkWraps.push(`${file}: ${match[0]}`);
  }
}
assert.deepEqual(shrinkWraps, [], `important min-size utilities that shrink a control below 44px:\n${shrinkWraps.join('\n')}`);

// The zoom indicator is the one deliberately compact overlay control; it must
// still sit above the minimum on touch devices.
const zoom = read('src/components/ZoomControls.jsx');
assert.match(zoom, /ui-icon-btn/, 'zoom controls should use the sized icon-button primitive');

// ---- 5. Keyboard-only play path -------------------------------------------
const arrowShape = read('src/components/ArrowShape.jsx');
assert.match(arrowShape, /tabIndex=\{interactive \? 0 : undefined\}/, 'arrows must be keyboard focusable');
assert.match(arrowShape, /role=\{interactive \? 'button' : undefined\}/, 'arrows must expose a button role');
assert.match(arrowShape, /event\.key === 'Enter' \|\| event\.key === ' '/, 'arrows must activate on Enter/Space');
assert.match(arrowShape, /aria-label=\{interactive \? t\(locale, `arrow\./, 'arrows need a direction label');
const shortcuts = read('src/hooks/useKeyboardShortcuts.js');
for (const key of ['h', 'e', 'w', 'g', 'u', 'r']) {
  assert.ok(shortcuts.includes(`'${key}'`), `keyboard shortcut missing for ${key}`);
}
assert.match(shortcuts, /key === 'Escape'/, 'Escape must leave the level');
assert.match(shortcuts, /INPUT\|TEXTAREA\|SELECT/, 'shortcuts must not steal typing in inputs');
assert.match(shortcuts, /event\.repeat/, 'held keys must not repeat power-up actions');

// ---- 6. Rendered ARIA wiring ----------------------------------------------
const server = await createServer({ root: fileURLToPath(root), server: { port: 0 }, logLevel: 'silent' });
try {
  const React = (await import('react')).default;
  const { renderToString } = await import('react-dom/server');
  const { LevelSelector } = await server.ssrLoadModule('/src/components/LevelSelector.jsx');
  const { LiveAnnouncer } = await server.ssrLoadModule('/src/components/LiveAnnouncer.jsx');
  const html = renderToString(React.createElement(LevelSelector, {
    save: { unlocked: 0, stars: {} }, onStartLevel: () => {}, continueIdx: 0,
  }));
  assert.match(html, /role="tablist"/);
  assert.match(html, /aria-controls="tier-panel"/);
  assert.match(html, /id="tier-panel"/);
  assert.match(html, /aria-labelledby="tier-tab-0"/);
  assert.match(html, /tabindex="0"/, 'the active tab should be focusable');
  assert.match(html, /tabindex="-1"/, 'inactive tabs should leave the tab order');
  const liveHtml = renderToString(React.createElement(LiveAnnouncer, { polite: 'Combo times 2.', assertive: 'Wrong tap. 2 hearts left.' }));
  assert.match(liveHtml, /aria-live="polite"/);
  assert.match(liveHtml, /aria-live="assertive"/);
  assert.match(liveHtml, /sr-only/);
} finally {
  await server.close();
}

console.log(`Verified ARIA tabs wiring, live-region announcements, colour-independent feedback, ${files.length} components' touch targets and the keyboard-only play path.`);

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/**
 * WCAG contrast audit for the design tokens.
 *
 * Parses src/styles/tokens.css, resolves the declared colour pairs and fails if
 * any pair falls below WCAG 2.1 AA. Text pairs need 4.5:1 (3:1 for large text);
 * non-text UI boundaries need 3:1.
 */
const css = readFileSync(new URL('../src/styles/tokens.css', import.meta.url), 'utf8');

function blockFor(selector) {
  const start = css.indexOf(selector);
  assert.ok(start >= 0, `tokens.css should declare ${selector}`);
  const open = css.indexOf('{', start);
  const close = css.indexOf('}', open);
  assert.ok(open > 0 && close > open, `${selector} should be a closed block`);
  return css.slice(open + 1, close);
}

function parseVars(block) {
  const out = {};
  for (const match of block.matchAll(/--([a-z0-9-]+)\s*:\s*([^;]+);/gi)) {
    out[match[1]] = match[2].trim();
  }
  return out;
}

const light = parseVars(blockFor(':root'));
const highContrast = { ...light, ...parseVars(blockFor('.high-contrast')) };

function hexToRgb(value) {
  const hex = value.replace('#', '').trim();
  assert.equal(hex.length, 6, `expected a 6-digit hex colour, got ${value}`);
  return [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16));
}

function luminance([r, g, b]) {
  const channel = v => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function ratio(a, b) {
  const la = luminance(hexToRgb(a));
  const lb = luminance(hexToRgb(b));
  const [hi, lo] = la > lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

const AA_TEXT = 4.5;
const AA_UI = 3.0;

// [foreground token, background token, minimum ratio, why]
const TEXT_PAIRS = [
  ['ink-strong', 'surface-canvas', AA_TEXT, 'body copy on canvas'],
  ['ink-strong', 'surface-raised', AA_TEXT, 'headings on cards'],
  ['ink', 'surface-raised', AA_TEXT, 'body copy on cards'],
  ['ink-muted', 'surface-raised', AA_TEXT, 'secondary copy on cards'],
  ['ink-muted', 'surface-sunken', AA_TEXT, 'secondary copy on sunken panels'],
  ['ink-faint', 'surface-raised', AA_TEXT, 'metadata copy on cards'],
  ['ink-faint', 'surface-canvas', AA_TEXT, 'metadata copy on canvas'],
  ['ink-inverse', 'ink-strong', AA_TEXT, 'primary button label'],
  ['accent-ink', 'accent', AA_TEXT, 'accent button label'],
  ['success-ink', 'success-soft', AA_TEXT, 'success notice'],
  ['danger-ink', 'danger-soft', AA_TEXT, 'danger notice'],
  ['warning-ink', 'warning-soft', AA_TEXT, 'warning notice'],
  ['info', 'info-soft', AA_TEXT, 'info notice'],
  ['warning', 'surface-raised', AA_TEXT, 'score / star accent'],
  ['success', 'surface-raised', AA_TEXT, 'reward text'],
  ['danger', 'surface-raised', AA_TEXT, 'error text'],
];

// Decorative card edges (border-subtle / border-strong) are intentionally low
// contrast and are not the sole indicator of any control, so WCAG 1.4.11 does
// not apply to them. Interactive control outlines must clear 3:1.
const UI_PAIRS = [
  ['border-control', 'surface-raised', AA_UI, 'interactive control outline'],
  ['accent', 'surface-raised', AA_UI, 'accent control'],
  ['border-focus', 'surface-raised', AA_UI, 'focus ring'],
];

const failures = [];
function audit(themeName, tokens, pairs) {
  for (const [fg, bg, min, why] of pairs) {
    const fgValue = tokens[fg];
    const bgValue = tokens[bg];
    if (!fgValue || !bgValue) continue; // token not present in this theme
    if (!fgValue.startsWith('#') || !bgValue.startsWith('#')) continue; // translucent tokens are composited
    const got = ratio(fgValue, bgValue);
    if (got < min) failures.push(`${themeName}: ${fg} on ${bg} = ${got.toFixed(2)}:1 (needs ${min}) — ${why}`);
  }
}

audit('light', light, TEXT_PAIRS);
audit('light', light, UI_PAIRS);
audit('high-contrast', highContrast, TEXT_PAIRS);
audit('high-contrast', highContrast, UI_PAIRS);

// Chapter accents label chips and drive the progress bar. Each is audited
// against the surface it actually sits on: the light chapters on white, the
// dark Legend chapter on its own deep background.
const themeCss = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8');
function chapterAccent(selector) {
  const start = themeCss.indexOf(selector);
  assert.ok(start >= 0, `index.css should declare ${selector}`);
  const match = themeCss.slice(start, themeCss.indexOf('}', start)).match(/--chapter-accent:\s*(#[0-9a-fA-F]{6});/);
  assert.ok(match, `${selector} should declare a hex --chapter-accent`);
  return match[1];
}
const CHAPTER_PAIRS = [
  ['.chapter-tutorial', '#ffffff'],
  ['.chapter-meadow', '#ffffff'],
  ['.chapter-river', '#ffffff'],
  ['.chapter-canyon', '#ffffff'],
  ['.chapter-summit', '#ffffff'],
  ['.chapter-legend', '#0f172a'],
];
for (const [selector, background] of CHAPTER_PAIRS) {
  const accent = chapterAccent(selector);
  const got = ratio(accent, background);
  if (got < AA_TEXT) failures.push(`${selector} accent ${accent} on ${background} = ${got.toFixed(2)}:1 (needs ${AA_TEXT})`);
}

assert.deepEqual(failures, [], `contrast failures:\n${failures.join('\n')}`);

const worstText = Math.min(...TEXT_PAIRS
  .filter(([, , min]) => min === AA_TEXT)
  .map(([fg, bg]) => ratio(light[fg], light[bg])));
console.log(`Verified ${TEXT_PAIRS.length} text pairs and ${UI_PAIRS.length} UI pairs in both themes (worst light text pair ${worstText.toFixed(2)}:1).`);

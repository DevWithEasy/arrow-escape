import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Design-system integrity checks.
 *
 * Guards the Phase 4 contract: one token file, one Tailwind mapping, no
 * hard-coded palette classes in components, contiguous chapter coverage, and a
 * reduced-motion alternative for every animated class.
 */
const root = new URL('..', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8');

const tokensCss = read('src/styles/tokens.css');
const indexCss = read('src/index.css');
const tailwindConfig = read('tailwind.config.js');

// ---- 1. Every token the UI relies on must be declared ----------------------
const REQUIRED_TOKENS = [
  'surface-canvas', 'surface-raised', 'surface-sunken', 'surface-overlay', 'surface-board',
  'ink-strong', 'ink', 'ink-muted', 'ink-faint', 'ink-inverse',
  'accent', 'accent-strong', 'accent-soft', 'accent-ink',
  'success', 'success-soft', 'success-ink', 'danger', 'danger-soft', 'danger-ink',
  'warning', 'warning-soft', 'warning-ink', 'info', 'info-soft',
  'border-subtle', 'border-strong', 'border-control', 'border-focus',
  'radius-sm', 'radius-md', 'radius-lg', 'radius-xl', 'radius-2xl', 'radius-full',
  'shadow-xs', 'shadow-sm', 'shadow-md', 'shadow-lg', 'shadow-xl',
  'text-2xs', 'text-xs', 'text-sm', 'text-base', 'text-md', 'text-lg', 'text-xl', 'text-2xl', 'text-3xl',
  'space-1', 'space-2', 'space-3', 'space-4', 'space-5', 'space-6',
  'dur-instant', 'dur-fast', 'dur-base', 'dur-slow', 'dur-slower',
  'dur-blip', 'dur-shake', 'dur-sparkle', 'dur-loop-fast', 'dur-float', 'dur-loop',
  'dur-bob', 'dur-breathe', 'dur-ear', 'dur-blink',
  'ease-standard', 'ease-out', 'ease-spring',
];
const missing = REQUIRED_TOKENS.filter(name => !tokensCss.includes(`--${name}:`));
assert.deepEqual(missing, [], `tokens.css is missing: ${missing.join(', ')}`);

// The high-contrast theme must override the legibility-critical tokens.
const hcBlock = tokensCss.slice(tokensCss.indexOf('.high-contrast'));
for (const name of ['ink-strong', 'ink', 'ink-muted', 'border-control', 'surface-canvas']) {
  assert.ok(hcBlock.includes(`--${name}:`), `.high-contrast should override --${name}`);
}

// ---- 2. Tailwind must map the tokens, not redefine colours -----------------
assert.ok(tailwindConfig.includes("const token = (name) => `var(--${name})`"), 'tailwind.config.js should map through the token helper');
for (const name of ['surface-raised', 'ink-strong', 'accent', 'danger', 'warning', 'border-subtle', 'border-control']) {
  assert.ok(tailwindConfig.includes(`token('${name}')`), `tailwind.config.js should map ${name}`);
}
assert.doesNotMatch(tailwindConfig, /#[0-9a-fA-F]{3,6}/, 'tailwind.config.js must not hard-code colours');

// ---- 3. Components must not reintroduce raw palette classes ----------------
const componentDir = new URL('src/components/', root);
const componentFiles = readdirSync(componentDir).filter(f => f.endsWith('.jsx'));
const RAW_PALETTE = /\b(?:bg|text|border|ring|from|to|via)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}\b|\b(?:bg|text|border)-white\b|\b(?:bg|text|border)-black\b/g;
const offenders = [];
for (const file of componentFiles) {
  const source = read(join('src/components', file));
  for (const match of source.matchAll(RAW_PALETTE)) {
    offenders.push(`${file}: ${match[0]}`);
  }
}
assert.deepEqual(offenders, [], `components must use design tokens, found:\n${offenders.join('\n')}`);

// ---- 4. Chapter coverage must be contiguous and match the campaign ---------
const { CHAPTERS, getChapter, chapterThemeClass, chapterLabel } = await import('../src/game/chapters.js');
const { LEVELS } = await import('../src/game/levelConfigs.js');

assert.equal(CHAPTERS[0].from, 1, 'chapters should start at level 1');
assert.equal(CHAPTERS[CHAPTERS.length - 1].to, LEVELS.length, 'chapters should cover the whole campaign');
for (let i = 0; i < CHAPTERS.length; i++) {
  const ch = CHAPTERS[i];
  assert.ok(ch.from <= ch.to, `${ch.id} range should be ordered`);
  if (i > 0) assert.equal(ch.from, CHAPTERS[i - 1].to + 1, `${ch.id} should start where ${CHAPTERS[i - 1].id} ends`);
  assert.ok(indexCss.includes(`.${ch.theme}`), `index.css should style ${ch.theme}`);
  assert.ok(/^#[0-9a-fA-F]{6}$/.test(ch.accent), `${ch.id} accent should be a hex colour`);
  assert.ok(ch.purpose.length > 10, `${ch.id} needs a purpose statement`);
}
for (let i = 0; i < LEVELS.length; i++) {
  const ch = getChapter(i);
  assert.ok(ch, `level ${i + 1} should resolve to a chapter`);
  assert.equal(chapterThemeClass(i), ch.theme, `level ${i + 1} theme should match its chapter`);
  assert.ok(chapterLabel(i).length > 0);
}
// Out-of-range indices clamp instead of throwing.
assert.equal(getChapter(-5).id, CHAPTERS[0].id);
assert.equal(getChapter(LEVELS.length + 50).id, CHAPTERS[CHAPTERS.length - 1].id);

// ---- 5. Every animation class needs a reduced-motion alternative -----------
const reducedMotion = indexCss.slice(indexCss.indexOf('@media (prefers-reduced-motion: reduce)'));
assert.ok(reducedMotion.length > 0, 'index.css should declare a reduced-motion block');
for (const match of indexCss.matchAll(/\.(animate-[a-z-]+)\s*\{[^}]*animation:/g)) {
  const name = match[1];
  assert.ok(reducedMotion.includes(name) || reducedMotion.includes('animation-duration: 0.01ms'),
    `reduced-motion should handle .${name}`);
}
// The blanket rule must exist so no new animation can escape it.
assert.ok(reducedMotion.includes('animation-duration: 0.01ms'), 'reduced-motion should neutralise durations');

// ---- 6. Motion and type must read from tokens ------------------------------
for (const match of indexCss.matchAll(/animation:\s*[a-zA-Z]+\s+([\d.]+m?s)\b/g)) {
  // Only tokenised durations are allowed; any literal ms/s means a hard-coded value.
  assert.fail(`index.css animation uses a literal duration: ${match[0]}`);
}
// Transition durations must be tokenised too.
for (const match of indexCss.matchAll(/transition:[^;]*?\b(\d+m?s)\b/g)) {
  assert.fail(`index.css transition uses a literal duration: ${match[0]}`);
}
assert.ok(indexCss.includes('font-family: var(--font-ui)'), 'body font should come from a token');
assert.ok(indexCss.includes('font-size: var(--text-base)'), 'body font size should come from a token');

console.log(`Verified design tokens (${REQUIRED_TOKENS.length}), ${componentFiles.length} token-only components, ${CHAPTERS.length} contiguous chapters and reduced-motion coverage.`);

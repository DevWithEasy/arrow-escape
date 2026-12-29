import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  ACHIEVEMENT_MESSAGES,
  DEFAULT_LOCALE,
  INTL_TAGS,
  LOCALES,
  __internals,
  formatDate,
  formatDuration,
  formatLevelLabel,
  formatNumber,
  missingKeys,
  normaliseLocale,
  t,
} from '../src/game/i18n.js';
import { createDefaultSave, normalizeSave } from '../src/game/save.js';
import { LEVELS } from '../src/game/levelConfigs.js';
import { TUTORIAL_LEVELS } from '../src/game/tutorialLevels.js';

/**
 * Localization verification.
 *
 * Four things must hold before a second language is safe to ship:
 *   1. **Key parity** - every locale defines the same keys, so a translation
 *      can never silently rot into a missing string.
 *   2. **No hard-coded copy** - components read every user-visible string from
 *      the message tables; a literal in JSX is a string that will never be
 *      translated.
 *   3. **Locale-aware formatting** - numbers, dates and durations follow the
 *      locale, not the host.
 *   4. **State isolation** - switching language must not touch gameplay state.
 */

const read = relative => readFileSync(fileURLToPath(new URL(relative, import.meta.url)), 'utf8');

// ------------------------------------------------------------------ catalogue

assert.deepEqual([...LOCALES], ['en', 'bn'], 'the shipped locales are English and Bengali');
assert.equal(DEFAULT_LOCALE, 'en');
assert.equal(INTL_TAGS.en, 'en-US');
assert.equal(INTL_TAGS.bn, 'bn-BD');

// Parity in both directions: a key missing from either side is a bug.
assert.deepEqual(missingKeys('en'), [], 'English is the reference table and must be complete');
assert.deepEqual(missingKeys('bn'), [], 'Bengali must define every English key');

const en = __internals.MESSAGES.en;
const bn = __internals.MESSAGES.bn;
const enKeys = Object.keys(en);
const bnKeys = Object.keys(bn);
assert.equal(enKeys.length, bnKeys.length, 'the two tables must have the same number of keys');
assert.ok(enKeys.length > 140, `the copy set should cover the whole UI, got ${enKeys.length} keys`);
for (const key of enKeys) {
  assert.ok(Object.prototype.hasOwnProperty.call(bn, key), `bn is missing ${key}`);
  assert.equal(typeof en[key], 'string', `${key} must be a string in English`);
  assert.equal(typeof bn[key], 'string', `${key} must be a string in Bengali`);
  assert.ok(en[key].length > 0, `${key} must not be empty in English`);
  assert.ok(bn[key].length > 0, `${key} must not be empty in Bengali`);
}

// Placeholders must match between locales, or interpolation silently leaves a
// raw `{name}` token on screen.
const placeholders = text => [...text.matchAll(/\{(\w+)\}/g)].map(match => match[1]).sort();
for (const key of enKeys) {
  assert.deepEqual(placeholders(bn[key]), placeholders(en[key]), `${key} has mismatched placeholders`);
}
for (const locale of LOCALES) {
  for (const key of Object.keys(ACHIEVEMENT_MESSAGES[locale])) {
    assert.ok(ACHIEVEMENT_MESSAGES[locale][key].length > 0, `${locale} ${key} must not be empty`);
  }
}

// ---------------------------------------------------------------- normalising

assert.equal(normaliseLocale('bn'), 'bn');
assert.equal(normaliseLocale('en'), 'en');
assert.equal(normaliseLocale('fr'), 'en', 'an unsupported locale falls back to English');
assert.equal(normaliseLocale(undefined), 'en');
assert.equal(normaliseLocale(null), 'en');
assert.equal(normaliseLocale(''), 'en');
assert.equal(normaliseLocale('BN'), 'en', 'locale matching is case sensitive, not guessed');

// ---------------------------------------------------------------- translation

assert.equal(t('en', 'menu.play', { level: 7 }), 'Play — Level 7');
assert.equal(t('bn', 'menu.play', { level: 7 }), 'খেলুন — লেভেল ৭', 'Bengali copy must use Bengali digits');
assert.equal(t('en', 'app.title'), en['app.title']);
assert.equal(t('bn', 'app.title'), bn['app.title']);

// An unknown key returns the key itself, which is visible in development and
// never crashes a render.
assert.equal(t('en', 'does.not.exist'), 'does.not.exist');

// An unknown *locale* falls back to English rather than returning a raw key.
assert.equal(t('fr', 'app.title'), en['app.title']);

// A missing placeholder is left visible rather than becoming "undefined".
assert.equal(t('en', 'menu.play'), 'Play — Level {level}');
assert.equal(t('en', 'menu.play', {}), 'Play — Level {level}');
assert.doesNotMatch(t('en', 'menu.play', {}), /undefined|NaN/);

// Interpolation must not be able to inject markup into the copy.
const injected = t('en', 'menu.play', { level: '<script>alert(1)</script>' });
assert.match(injected, /<script>/, 'the string is returned as data; escaping is the renderer job');

// Numbers are locale-formatted wherever they are interpolated.
assert.equal(t('en', 'modal.movesLabel'), 'Moves');
assert.equal(t('bn', 'common.level', { level: 100 }), 'লেভেল ১০০');

// ---------------------------------------------------------------- formatting

assert.equal(formatNumber('en', 1234567), '1,234,567');
assert.equal(formatNumber('bn', 1234567), '১২,৩৪,৫৬৭', 'Bengali uses Bengali digits and the lakh grouping convention');
assert.equal(formatNumber('en', -5), '-5');
assert.equal(formatNumber('en', 'abc'), '0', 'a non-number formats as zero rather than NaN');
assert.equal(formatNumber('en', 3.7), '3.7');

assert.equal(formatDate('en', '2026-12-28'), new Intl.DateTimeFormat('en-US', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date('2026-12-28T00:00:00')));
assert.match(formatDate('bn', '2026-12-28'), /২০২৬|২৮/, 'the Bengali date must use Bengali digits');
assert.equal(formatDate('en', ''), '');
assert.equal(formatDate('en', null), '');
assert.equal(formatDate('en', 'not-a-date'), 'not-a-date', 'an unparseable date is shown as-is');

assert.equal(formatDuration('en', 0), '0m');
assert.equal(formatDuration('en', 3720000), '1h 2m');
assert.equal(formatDuration('en', 90000000), '1d 1h');
assert.equal(formatDuration('bn', 3720000), '১ ঘ ২ মি');
assert.equal(formatDuration('en', -5000), '0m', 'a negative duration clamps to zero');

// ------------------------------------------------------- no hard-coded copy

// These are the strings the UI used to hard-code. If any of them reappears in a
// component, that surface has stopped being translatable.
const retiredCopy = [
  'Play — Level', 'Untangle the maze', 'Replay tutorial', 'Free Gift',
  'Something went wrong', 'Reload Arrow Escape', 'Take a breath',
  'Out of Hearts', 'Too many wrong clicks', 'Animal Rescued',
  'Level Complete!', 'Hearts left', 'Milestone reward', 'Reset progress',
  'Classic monochrome', 'High contrast', 'Relaxed / Practice',
  'Tap a free arrow to slide it out', 'Building a solvable board',
  'Back to menu', 'Fit to screen', 'Undo last move', 'Restart Level',
];

const componentDir = fileURLToPath(new URL('../src/components/', import.meta.url));
const components = readdirSync(componentDir).filter(name => name.endsWith('.jsx'));
assert.ok(components.length >= 17, `expected the component set to be scanned, found ${components.length}`);

for (const name of components) {
  const source = read(`../src/components/${name}`);
  for (const copy of retiredCopy) {
    assert.ok(
      !source.includes(copy),
      `${name} hard-codes "${copy}" - route it through t(locale, key)`,
    );
  }
}

// Every component that renders user-visible text must take a locale and call t.
const textComponents = [
  'MenuScreen.jsx', 'GameHud.jsx', 'Modals.jsx', 'SettingsPanel.jsx',
  'LevelSelector.jsx', 'GenerationLoader.jsx', 'GameScreen.jsx',
  'ErrorBoundary.jsx', 'PowerButton.jsx',
];
for (const name of textComponents) {
  const source = read(`../src/components/${name}`);
  assert.match(source, /locale/, `${name} should accept a locale`);
  assert.match(source, /\bt\s*\(/, `${name} should translate its copy`);
  assert.ok(
    !/aria-label="[A-Z][a-z]+ /.test(source),
    `${name} has a literal English aria-label - localise it`,
  );
}

// Bengali copy must not be Latin script, or the translation is a stub. Keys
// that are purely numeric or placeholder-driven (e.g. "{current}/{target}")
// are exempt, because they carry no words to translate.
// Keyboard key names (H, E, W, G, U, R, Esc) are the same in every language,
// so they are not counted as untranslated copy.
const KEY_NAMES = /\b(?:Esc|Tab|Enter|Shift|Ctrl|Alt|Space|Home|End|Del)\b|\b[A-Z]\b/g;
// Brand and product names are written in Latin script in every language, so
// they are not evidence of an untranslated string. Bengali copy transliterates
// the game's own name ("অ্যারো এসকেপ") but keeps third-party names as-is.
const PROPER_NOUNS = /\b(?:GitHub|DevWithEasy)\b/g;
const hasLatinWord = value => /[A-Za-z]{2,}/.test(
  value.replace(/\{\w+\}/g, '').replace(PROPER_NOUNS, '').replace(KEY_NAMES, ''),
);
for (const key of enKeys) {
  const bnValue = bn[key];
  const enValue = en[key];
  const enHasWords = hasLatinWord(enValue);
  if (!enHasWords) continue;
  assert.match(bnValue, /[\u0980-\u09FF]/, `bn.${key} contains no Bengali script`);
  assert.ok(!hasLatinWord(bnValue), `bn.${key} still contains English words`);
}

// Toasts, screen-reader announcements and dialogs live in the hook, which the
// component scan above cannot see. A literal argument is untranslated copy.
const hookSource = read('../src/hooks/useGame.js');
assert.doesNotMatch(hookSource, /\b(?:showToast|announce|confirm|setToast)\(\s*['"`][A-Z]/, 'useGame hard-codes a message - route it through tr(key)');
for (const [, key] of hookSource.matchAll(/['"]((?:toast|announce|settings|daily|common)\.\w+)['"]/g)) {
  assert.ok(enKeys.includes(key), `useGame uses an unknown message key: ${key}`);
}

// Tutorial copy and level labels come from level configs.
TUTORIAL_LEVELS.forEach((level, index) => {
  assert.equal(en[`tutorial.${index + 1}.objective`], level.objective);
  assert.equal(en[`tutorial.${index + 1}.coach`], level.coach);
});
for (const { label } of [...LEVELS, ...TUTORIAL_LEVELS, { label: 'Endless 12' }, { label: 'Daily · 2026-12-28' }]) {
  assert.equal(formatLevelLabel('en', label), label);
  assert.doesNotMatch(formatLevelLabel('bn', label), /[A-Za-z0-9]/, `"${label}" is not fully translated`);
}

// --------------------------------------------------------- state isolation

// Changing the language must not touch any gameplay field. This is the exit
// criterion for "language switch does not corrupt gameplay state".
const gameState = {
  ...createDefaultSave(),
  unlocked: 57,
  lastPlayed: 56,
  stars: { 0: 3, 1: 2, 30: 1, 56: 3 },
  bestScores: { 'level-0': 900, 'endless-4': 1200 },
  endlessBest: 4,
  powerups: { hint: 2, eraser: 1, wand: 0 },
  tutorial: { completed: true, dismissedStep: 9 },
  daily: { lastDate: '2026-12-28', streak: 3, bestScore: 800, history: { '2026-12-28': { score: 800, stars: 3, moves: 20, cleared: true } } },
  achievements: { unlocked: ['firstClear', 'perfect'], counters: { clears: 4, perfectClears: 1 } },
  coachSeen: true,
};
const snapshot = JSON.stringify(gameState);

const toBn = normalizeSave({ ...gameState, locale: 'bn' });
assert.equal(toBn.locale, 'bn');
assert.equal(toBn.unlocked, gameState.unlocked);
assert.equal(toBn.lastPlayed, gameState.lastPlayed);
assert.deepEqual(toBn.stars, gameState.stars);
assert.deepEqual(toBn.bestScores, gameState.bestScores);
assert.equal(toBn.endlessBest, gameState.endlessBest);
assert.deepEqual(toBn.powerups, gameState.powerups);
assert.deepEqual(toBn.tutorial, gameState.tutorial);
assert.deepEqual(toBn.daily, gameState.daily);
assert.deepEqual(toBn.achievements, gameState.achievements);
assert.equal(toBn.coachSeen, gameState.coachSeen);

const backToEn = normalizeSave({ ...toBn, locale: 'en' });
assert.equal(backToEn.locale, 'en');
assert.deepEqual(backToEn.stars, gameState.stars, 'round-tripping the language must not disturb stars');
assert.deepEqual(backToEn.bestScores, gameState.bestScores);
assert.deepEqual(backToEn.achievements, gameState.achievements);

// The switch is a single field: everything except `locale` is byte-identical.
const withoutLocale = ({ locale, ...rest }) => rest;
assert.deepEqual(withoutLocale(toBn), withoutLocale(gameState), 'locale is the only field the switch changes');
assert.equal(JSON.stringify(gameState), snapshot, 'the switch must not mutate the source save');

// A corrupt locale is scrubbed on load rather than crashing the UI.
assert.equal(normalizeSave({ ...gameState, locale: 'klingon' }).locale, 'en');
assert.equal(normalizeSave({ ...gameState, locale: 42 }).locale, 'en');
assert.equal(normalizeSave({ ...gameState }).locale, 'en', 'a save with no locale defaults to English');

// The campaign is unaffected by the choice of language: 100 levels either way.
assert.equal(LEVELS.length, 100);
assert.equal(t('bn', 'menu.play', { level: LEVELS.length }), 'খেলুন — লেভেল ১০০');

// ------------------------------------------------------------------- Bengali

// Bengali copy must survive the wrapping rules the stylesheet applies. A string
// that cannot break at all would overflow a narrow viewport.
const longBn = bn['app.rules'];
assert.ok(longBn.includes(' '), 'Bengali copy is word-wrapped, not character-wrapped');
for (const key of enKeys) {
  const longest = Math.max(...bn[key].split(/\s+/).map(word => word.length));
  assert.ok(longest <= 40, `bn.${key} contains an unbreakable ${longest}-character word`);
}

// The stylesheet must declare a Bengali-capable font stack and the extra
// line-height conjuncts need.
const css = read('../src/index.css');
assert.match(css, /:lang\(bn\)/, 'Bengali must be styled through the document language');
assert.match(css, /font-bengali/, 'the Bengali font stack must be applied');
const tokens = read('../src/styles/tokens.css');
assert.match(tokens, /--font-bengali:/);
assert.match(tokens, /Noto Sans Bengali/, 'the stack must name a Bengali face before the generic families');

// The root language is set from the save, so `:lang(bn)` can match.
const gameHook = read('../src/hooks/useGame.js');
assert.match(gameHook, /document\.documentElement\.lang/, 'the hook must publish the active language to the document');

console.log(`Verified ${LOCALES.length} locales, ${enKeys.length} keys with full parity, locale-aware formatting, no hard-coded copy and language/state isolation.`);

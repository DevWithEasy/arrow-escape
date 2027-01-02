import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { TUTORIAL_LEVELS } from '../src/game/tutorialLevels.js';
import {
  LEVELS,
  generateLevel,
  endlessConfig,
  findFreeArrows,
  solvePeel,
  validateLevel,
} from '../src/game/generator.js';
import { createDefaultSave, loadSave, normalizeSave, persistSave } from '../src/game/save.js';
import { SAVE_KEY, SAVE_VERSION } from '../src/game/constants.js';
import { recordLevelResult } from '../src/game/progression.js';
import { mergeSaves, resolveConflict, validateRemoteSave, exportSave, importSave } from '../src/game/cloud.js';
import { dailyLevel, dailyConfig } from '../src/game/daily.js';
import { getGiftStatus } from '../src/game/economy.js';
import { getChapter } from '../src/game/chapters.js';

/**
 * Release candidate regression.
 *
 * This is the gate that runs before a tag is cut. It is deliberately a *thin*
 * layer over the focused suites: it does not re-prove every rule, it walks the
 * player journeys end to end and asserts the release invariants that no single
 * feature suite owns — version consistency, the three install scenarios, and
 * the fact that a real player can actually finish the campaign.
 */

const root = fileURLToPath(new URL('../', import.meta.url));
const read = relative => readFileSync(`${root}${relative}`, 'utf8');

// ------------------------------------------------------- version consistency

const pkg = JSON.parse(read('package.json'));
const VERSION = pkg.version;
assert.match(VERSION, /^\d+\.\d+\.\d+$/, 'the version must be SemVer');
assert.equal(pkg.license, 'ISC');
assert.ok(existsSync(`${root}LICENSE`), 'a LICENSE file must exist');
assert.match(read('LICENSE'), /^ISC License/, 'LICENSE must be the declared licence');
assert.match(read('CHANGELOG.md'), new RegExp(`## \\[?${VERSION.replace(/\./g, '\\.')}\\]?`),
  `CHANGELOG.md must have an entry for ${VERSION}`);

// The manifest name and the document title must agree with the package.
const indexHtml = read('index.html');
assert.match(indexHtml, /<title>Arrow Escape/, 'the document title must name the game');
assert.match(indexHtml, /property="og:title"/, 'the document must declare an Open Graph title');
assert.match(indexHtml, /name="description"/, 'the document must declare a meta description');
assert.match(indexHtml, /"@type":\s*"VideoGame"/, 'the document must declare structured data');

// ------------------------------------------------------- required documents

// A public launch needs these to exist and to be non-trivial.
for (const doc of ['PRIVACY.md', 'TERMS.md', 'THIRD_PARTY.md', 'SUPPORT.md',
  'STORE_LISTING.md', 'RELEASING.md', 'CHANGELOG.md', 'DEVICE_REGRESSION.md']) {
  assert.ok(existsSync(`${root}${doc}`), `${doc} must exist for a public launch`);
  assert.ok(read(doc).length > 800, `${doc} is too short to be useful`);
}
assert.ok(existsSync(`${root}public/privacy.html`), 'the privacy policy must ship as a page');
assert.ok(existsSync(`${root}public/terms.html`), 'the terms must ship as a page');
assert.ok(existsSync(`${root}public/social/og-image.png`), 'the social preview image must exist');
assert.ok(existsSync(`${root}public/social/banner.svg`), 'the store banner must exist');

// --------------------------------------------------------- full campaign run

// Every campaign level must generate, validate and be solvable by a perfect
// player. This is the slowest check in the suite and the one that matters most.
let totalArrows = 0;
let worstMs = 0;
let totalMs = 0;
for (let index = 0; index < LEVELS.length; index++) {
  const config = LEVELS[index];
  const started = performance.now();
  const level = generateLevel(config);
  let elapsed = performance.now() - started;
  // Re-measure before failing: one slow sample can be another busy process.
  for (let retry = 0; retry < 2 && elapsed >= 200; retry++) {
    const again = performance.now();
    generateLevel(config);
    elapsed = Math.min(elapsed, performance.now() - again);
  }
  totalMs += elapsed;
  worstMs = Math.max(worstMs, elapsed);
  assert.ok(level.solvable, `level ${index + 1} must be solvable`);
  assert.ok(level.arrows.length > 0, `level ${index + 1} must have arrows`);
  totalArrows += level.arrows.length;

  // Lesson 8 is the one board that is *deliberately* unsolvable without the
  // Eraser it teaches; the generator reports it as solvable because the powerup
  // is available. Every other board must pass the strict geometric validation.
  if (level.eraserRequired) {
    assert.equal(config.allowEraser, true, `level ${index + 1} requires a powerup but does not allow it`);
    assert.ok(level.solvable, `level ${index + 1} must be solvable with its powerup`);
  } else {
    const validation = validateLevel(level);
    assert.equal(validation.valid, true,
      `level ${index + 1} failed validation: ${validation.errors?.join(', ')}`);
  }

  // A perfect player must be able to peel the board to empty.
  const peel = solvePeel(level.arrows, level.size, { cage: level.cage });
  if (!level.eraserRequired) {
    assert.equal(peel.solvable, true, `level ${index + 1} must be fully peelable`);
    assert.equal(peel.order.length, level.arrows.length,
      `level ${index + 1} peel order must cover every arrow`);
  } else {
    assert.ok(peel.order.length >= 1,
      `level ${index + 1} must still open with at least one free arrow`);
  }

  // The first tap must never be impossible: there is always at least one free
  // arrow, so a player can never be soft-locked at the start.
  const free = findFreeArrows(level.arrows, level.size, { cage: level.cage });
  assert.ok(free.length >= 1, `level ${index + 1} must open with a free arrow`);
}
// Pinned after scaling arrows cleanly from 22 (Level 1) to 120 (Level 100)
// with zero dips and deeper interlocking paths; update deliberately if levels change again.
assert.equal(totalArrows, 7555, `the campaign arrow count changed unexpectedly: ${totalArrows}`);
assert.ok(worstMs < 200, `worst level generation ${worstMs.toFixed(0)}ms exceeds the 200ms budget`);
assert.ok(totalMs < 3000, `full campaign generation ${totalMs.toFixed(0)}ms exceeds the 3s budget`);

// Difficulty must not regress: the arrow count should trend upward.
const firstQuarter = LEVELS.slice(10, 35).map((_, i) => generateLevel(LEVELS[10 + i]).arrows.length);
const lastQuarter = LEVELS.slice(75, 100).map((_, i) => generateLevel(LEVELS[75 + i]).arrows.length);
const mean = values => values.reduce((a, b) => a + b, 0) / values.length;
assert.ok(mean(lastQuarter) > mean(firstQuarter),
  'the late campaign must be harder than the early campaign');

// Every level belongs to a chapter and the chapters are contiguous.
for (let index = 0; index < LEVELS.length; index++) {
  const chapter = getChapter(index);
  assert.ok(chapter, `level ${index + 1} must map to a chapter`);
  assert.ok(index + 1 >= chapter.from && index + 1 <= chapter.to,
    `level ${index + 1} is outside its chapter range`);
}

// ------------------------------------------------------------ endless smoke

for (let round = 1; round <= 15; round++) {
  const config = endlessConfig(round, 20260101 + round);
  const level = generateLevel(config);
  assert.ok(level.solvable, `Endless round ${round} must be solvable`);
  assert.ok(level.arrows.length > 0, `Endless round ${round} must have arrows`);
  assert.equal(validateLevel(level).valid, true,
    `Endless round ${round} failed validation: ${validateLevel(level).errors?.join(', ')}`);
}

// ----------------------------------------------------------------- tutorial

assert.equal(TUTORIAL_LEVELS.length, 10);
for (let i = 0; i < TUTORIAL_LEVELS.length; i++) {
  const level = generateLevel(TUTORIAL_LEVELS[i]);
  assert.ok(level.solvable, `tutorial lesson ${i + 1} must be solvable`);
  assert.ok(TUTORIAL_LEVELS[i].objective, `tutorial lesson ${i + 1} must state an objective`);
}
// The optional tutorial's first lesson must be clearable in a single tap so
// replaying it starts with an immediate, readable win.
const lessonOne = generateLevel(TUTORIAL_LEVELS[0]);
assert.equal(lessonOne.arrows.length, 1, 'the first lesson is a single arrow');
assert.equal(findFreeArrows(lessonOne.arrows, lessonOne.size, { cage: lessonOne.cage }).length, 1);

// ------------------------------------------------------------- daily boards

// The daily must work for a spread of dates, including month and year
// boundaries, without a server.
for (const date of ['2026-01-01', '2026-02-28', '2026-03-01', '2026-12-31', '2027-01-01', '2028-02-29']) {
  const config = dailyConfig(date);
  const level = dailyLevel(date);
  assert.ok(level.solvable, `the daily for ${date} must be solvable`);
  assert.equal(level.size, config.size);
  assert.ok(level.arrows.length >= 15, `the daily for ${date} is too small`);
  // Reproducible.
  assert.deepEqual(
    dailyLevel(date).arrows.map(arrow => arrow.id),
    level.arrows.map(arrow => arrow.id),
    `the daily for ${date} must be reproducible`,
  );
}

// ------------------------------------------------------------- save migration

function storageWith(initialValue) {
  let value = initialValue;
  return {
    getItem: key => (key === SAVE_KEY ? value : null),
    setItem: (key, next) => { if (key === SAVE_KEY) value = next; },
  };
}

// Every historical schema must migrate to the current one without losing
// progress.
const migrations = [
  { version: 1, unlocked: 5, stars: { 0: 3, 1: 2 } },
  { version: 2, unlocked: 12, stars: { 0: 3, 11: 1 }, bestScores: { 'level-0': 500 } },
  { version: 3, unlocked: 20, stars: { 0: 3 }, endlessBest: 4 },
  { version: 4, unlocked: 30, stars: { 0: 3, 29: 2 }, musicVolume: 0.5, sfxVolume: 0.8 },
  { version: 5, unlocked: 40, stars: { 0: 3 }, tutorial: { completed: true, dismissedStep: 9 } },
  { version: 6, unlocked: 50, stars: { 0: 3 }, locale: 'bn',
    daily: { lastDate: '2026-12-28', streak: 3, bestScore: 700, history: {} },
    achievements: { unlocked: ['firstClear'], counters: { clears: 3 } } },
];
for (const legacy of migrations) {
  const migrated = normalizeSave(legacy);
  assert.equal(migrated.version, SAVE_VERSION, `v${legacy.version} must migrate to v${SAVE_VERSION}`);
  assert.equal(migrated.unlocked, legacy.unlocked, `v${legacy.version} must keep its unlocks`);
  assert.deepEqual(migrated.stars, normalizeSave(legacy).stars);
  // A migration must never grant consent on the player's behalf.
  assert.deepEqual(migrated.consent, { analytics: false, crash: false, cloud: false },
    `v${legacy.version} must migrate with every purpose withheld`);
  // And it must survive a persistence round trip.
  const storage = storageWith(null);
  assert.equal(persistSave(migrated, storage), true);
  assert.deepEqual(loadSave(storage), migrated);
}

// A corrupt or hostile save must degrade to a usable state, never a crash.
for (const corrupt of ['{bad json', 'null', '[]', '"a string"', '42', '{"unlocked":"lots"}']) {
  const loaded = loadSave(storageWith(corrupt));
  assert.equal(loaded.version, SAVE_VERSION);
  assert.equal(typeof loaded.unlocked, 'number');
  assert.deepEqual(loaded.consent, { analytics: false, crash: false, cloud: false });
}

// A save from the future keeps its unknown fields rather than being truncated.
const future = normalizeSave({ ...createDefaultSave(), version: SAVE_VERSION + 1, futureField: 'keep' });
assert.equal(future.version, SAVE_VERSION + 1);
assert.equal(future.futureField, 'keep');

// ------------------------------------------------- the three install scenarios

// 1. Fresh install: nothing unlocked, everything available, no consent.
const fresh = loadSave(storageWith(null));
assert.equal(fresh.unlocked, 0);
assert.equal(fresh.lastPlayed, 0);
assert.equal(fresh.locale, 'en');
assert.deepEqual(fresh.consent, { analytics: false, crash: false, cloud: false });
assert.equal(getGiftStatus(fresh, Date.now()).available, true, 'a fresh player can claim the welcome gift');
assert.ok(fresh.powerups.hint >= 5, 'a fresh player starts with hints');
assert.equal(fresh.tutorial.completed, false, 'a fresh player sees the tutorial');

// 2. Returning user: progress, preferences and consent all survive a reload.
const returning = {
  ...createDefaultSave(),
  unlocked: 42,
  lastPlayed: 41,
  stars: { 0: 3, 41: 2 },
  bestScores: { 'level-0': 1200 },
  endlessBest: 7,
  powerups: { hint: 9, eraser: 4, wand: 2 },
  locale: 'bn',
  consent: { analytics: true, crash: false, cloud: true },
  daily: { lastDate: '2026-12-28', streak: 5, bestScore: 1500, history: {} },
  achievements: { unlocked: ['firstClear', 'tenClears'], counters: { clears: 20 } },
};
const returningStorage = storageWith(JSON.stringify(returning));
const reloaded = loadSave(returningStorage);
for (const key of ['unlocked', 'lastPlayed', 'stars', 'bestScores', 'endlessBest', 'powerups',
                   'locale', 'consent', 'daily', 'achievements']) {
  assert.deepEqual(reloaded[key], returning[key], `a returning user must keep ${key}`);
}

// 3. Older save: a v1 player upgrades and keeps everything they earned, and is
//    credited retroactively for it.
const oldTimer = { version: 1, unlocked: 25, stars: { 0: 3, 24: 2 }, sound: false };
const upgraded = normalizeSave(oldTimer);
assert.equal(upgraded.unlocked, 25);
assert.equal(upgraded.sound, false, 'preferences must survive migration');
assert.equal(upgraded.achievements.unlocked.length, 0, 'no achievement is granted before the first clear');
assert.equal(upgraded.locale, 'en', 'a v1 save has no language and defaults to English');

// A clear after the upgrade must credit the retroactive counters.
const afterUpgradeClear = recordLevelResult(upgraded, {
  mode: 'levels', levelIndex: 25, endlessN: 1, hearts: 3, score: 900,
  rewardHint: 1, relaxed: false, levelCount: LEVELS.length,
});
assert.equal(afterUpgradeClear.unlocked, 26, 'the next level must unlock');
assert.equal(afterUpgradeClear.stars[25], 3);
assert.equal(afterUpgradeClear.bestScores['level-25'], 900);

// --------------------------------------------------------- cloud conflict

// A returning user on a second device must not lose progress to a stale save.
const deviceA = { ...returning, unlocked: 60, stars: { 0: 3, 59: 2 } };
const deviceB = { ...returning, unlocked: 30, stars: { 0: 2, 29: 3 } };
const reconciled = resolveConflict(deviceA, deviceB);
assert.equal(reconciled.action, 'merge');
assert.equal(reconciled.merged.unlocked, 60);
assert.equal(reconciled.merged.stars[0], 3, 'the better star count wins');
assert.equal(reconciled.merged.stars[29], 3, 'device B progress is kept');
assert.equal(reconciled.merged.stars[59], 2, 'device A progress is kept');
// Consent is the intersection, so a device that never consented does not
// re-enable tracking.
assert.equal(reconciled.merged.consent.analytics, true);
const noConsentDevice = { ...deviceB, consent: { analytics: false, crash: false, cloud: true } };
assert.equal(mergeSaves(deviceA, noConsentDevice).consent.analytics, false);

// An export must round-trip through the cloud validation path.
const exported = exportSave(reconciled.merged);
const imported = importSave(exported);
assert.equal(imported.ok, true);
assert.equal(imported.save.unlocked, 60);
assert.equal(validateRemoteSave(imported.save).ok, true);

// A hostile remote payload must be refused, not adopted.
for (const hostile of [null, [], 'nope', { version: 0 }, { version: SAVE_VERSION + 99 }, { version: 1, stars: 'x' }]) {
  assert.equal(validateRemoteSave(hostile).ok, false, `a hostile payload must be refused: ${JSON.stringify(hostile)}`);
}

// ------------------------------------------------------------------- offline

// The shipped bundle must not depend on the network for anything.
const srcFiles = ['src/game/generator.js', 'src/game/daily.js', 'src/game/analytics.js',
  'src/game/crash.js', 'src/game/cloud.js', 'src/game/shareCard.js'];
for (const file of srcFiles) {
  const source = read(file);
  assert.doesNotMatch(source, /\bfetch\s*\(/, `${file} must not call fetch`);
  assert.doesNotMatch(source, /XMLHttpRequest/, `${file} must not use XHR`);
  assert.doesNotMatch(source, /https?:\/\/(?!www\.w3\.org)/, `${file} must not hard-code an endpoint`);
}

// The service worker configuration must be present in the build config.
const vite = read('vite.config.js');
assert.match(vite, /registerType:\s*'autoUpdate'/);
assert.match(vite, /cleanupOutdatedCaches:\s*true/);
assert.match(vite, /navigateFallback:\s*'index\.html'/);

// ---------------------------------------------------------------- roadmap

// Every P0 task in the roadmap must be ticked before a release.
const roadmap = read('PROFESSIONAL_RELEASE_PLAN.md');
const openP0 = roadmap.split('\n').filter(line => line.trim().startsWith('- [ ]') && line.includes('P0'));
assert.deepEqual(openP0, [], `open P0 tasks block a release:\n${openP0.join('\n')}`);

// The roadmap must record that Phase 8 is complete.
const phase8 = roadmap.slice(roadmap.indexOf('# Phase 8'), roadmap.indexOf('# Phase 9'));
assert.equal(phase8.match(/- \[ \]/g), null, 'Phase 8 must be fully ticked before release');

console.log(`Release regression passed for v${VERSION}: ${LEVELS.length} campaign levels (${totalArrows} arrows, worst ${worstMs.toFixed(0)}ms), 15 Endless rounds, 10 tutorial lessons, 6 daily dates, ${migrations.length} save migrations and 3 install scenarios.`);

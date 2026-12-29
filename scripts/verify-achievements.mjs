import assert from 'node:assert/strict';
import {
  ACHIEVEMENTS,
  COUNTER_KEYS,
  achievementsAfterClear,
  achievementProgress,
  applyClearCounters,
  deriveCountersFromSave,
  evaluateAchievements,
  getAchievement,
  mergeCounters,
  newlyUnlockedIds,
} from '../src/game/achievements.js';
import { ACHIEVEMENT_MESSAGES } from '../src/game/i18n.js';
import { createDefaultSave, normalizeSave } from '../src/game/save.js';
import { SAVE_VERSION } from '../src/game/constants.js';
import { missingKeys } from '../src/game/i18n.js';

/**
 * Achievements verification.
 *
 * Three properties are checked:
 *   1. The catalogue is well formed and every achievement has localised copy.
 *   2. Counters are honest - additive where replays must count, maxima where
 *      only the best matters - and never decrease.
 *   3. An existing player upgrading to SAVE_VERSION 6 is credited for progress
 *      they already made, without inventing counters that cannot be inferred.
 */

// ------------------------------------------------------------------ catalogue

assert.equal(ACHIEVEMENTS.length, 9, 'the catalogue should hold the nine designed achievements');
const ids = new Set();
for (const achievement of ACHIEVEMENTS) {
  assert.ok(!ids.has(achievement.id), `duplicate achievement id: ${achievement.id}`);
  ids.add(achievement.id);
  assert.ok(achievement.target > 0, `${achievement.id} needs a positive target`);
  assert.ok(COUNTER_KEYS.includes(achievement.counter), `${achievement.id} uses an unknown counter: ${achievement.counter}`);
  assert.ok(achievement.nameKey && achievement.descKey, `${achievement.id} needs localised name and description keys`);
  assert.equal(getAchievement(achievement.id), achievement);
  // Both locales must carry the copy, otherwise the panel shows a raw key.
  for (const locale of ['en', 'bn']) {
    const table = ACHIEVEMENT_MESSAGES[locale];
    assert.ok(table, `missing achievement message table for ${locale}`);
    assert.ok(Object.prototype.hasOwnProperty.call(table, achievement.nameKey), `${locale} is missing ${achievement.nameKey}`);
    assert.ok(Object.prototype.hasOwnProperty.call(table, achievement.descKey), `${locale} is missing ${achievement.descKey}`);
  }
}
assert.equal(getAchievement('nope'), null);
assert.deepEqual(missingKeys('en'), [], 'English must define every key');
assert.deepEqual(missingKeys('bn'), [], 'Bengali must define every key');

// ----------------------------------------------------------------- progress

const firstClear = getAchievement('firstClear');
assert.deepEqual(
  achievementProgress(firstClear, {}),
  { current: 0, raw: 0, target: 1, done: false },
);
assert.deepEqual(
  achievementProgress(firstClear, { clears: 1 }),
  { current: 1, raw: 1, target: 1, done: true },
);
// Progress is capped at the target for display, but the raw value is kept.
const overrun = achievementProgress(getAchievement('tenClears'), { clears: 42 });
assert.equal(overrun.current, 10);
assert.equal(overrun.raw, 42);
assert.equal(overrun.done, true);

// Corrupt counters must not unlock anything or throw.
assert.deepEqual(achievementProgress(firstClear, { clears: 'abc' }), { current: 0, raw: 0, target: 1, done: false });
assert.deepEqual(achievementProgress(firstClear, { clears: -5 }), { current: 0, raw: 0, target: 1, done: false });
assert.deepEqual(achievementProgress(firstClear, null), { current: 0, raw: 0, target: 1, done: false });

// --------------------------------------------------------------- evaluation

assert.deepEqual(evaluateAchievements({}), []);
assert.deepEqual(evaluateAchievements({ clears: 1 }), ['firstClear']);
assert.deepEqual(evaluateAchievements({ clears: 10 }), ['firstClear', 'tenClears']);
assert.deepEqual(evaluateAchievements({ clears: 10, maxCombo: 5 }), ['firstClear', 'tenClears', 'combo5']);
assert.deepEqual(evaluateAchievements(null), [], 'a missing counter map unlocks nothing');

assert.deepEqual(newlyUnlockedIds({ clears: 10 }, ['firstClear']), ['tenClears']);
assert.deepEqual(newlyUnlockedIds({ clears: 10 }, ['firstClear', 'tenClears']), []);
assert.deepEqual(newlyUnlockedIds({ clears: 10 }, null), ['firstClear', 'tenClears']);

// ------------------------------------------------------------------- merging

assert.deepEqual(
  mergeCounters({ clears: 3, maxCombo: 4 }, { clears: 5, maxCombo: 2 }),
  { clears: 5, maxCombo: 4 },
  'mergeCounters keeps the maximum of each counter',
);
assert.deepEqual(mergeCounters(null, null), {}, 'merging empty maps is safe');

// ------------------------------------------------------------ clear folding

// Replays must count: a max merge would silently drop them.
const one = applyClearCounters({}, { perfect: true, noPowerup: true });
assert.equal(one.clears, 1);
assert.equal(one.perfectClears, 1);
assert.equal(one.noPowerClears, 1);

const two = applyClearCounters(one, { perfect: false, noPowerup: true });
assert.equal(two.clears, 2, 'every clear increments the clear count');
assert.equal(two.perfectClears, 1, 'a non-perfect clear must not increment perfectClears');
assert.equal(two.noPowerClears, 2);

// Maxima must never decrease, and must survive garbage input.
const withCombo = applyClearCounters(two, { maxCombo: 7, endlessBest: 12, maxLevelCleared: 40 });
assert.equal(withCombo.maxCombo, 7);
assert.equal(withCombo.endlessBest, 12);
assert.equal(withCombo.maxLevelCleared, 40);

const regressed = applyClearCounters(withCombo, { maxCombo: 2, endlessBest: 1, maxLevelCleared: 3 });
assert.equal(regressed.maxCombo, 7, 'a worse run must not lower the recorded best combo');
assert.equal(regressed.endlessBest, 12);
assert.equal(regressed.maxLevelCleared, 40);

const garbage = applyClearCounters(withCombo, { maxCombo: 'abc', endlessBest: null, maxLevelCleared: -4 });
assert.equal(garbage.maxCombo, 7);
assert.equal(garbage.endlessBest, 12);
assert.equal(garbage.maxLevelCleared, 40);

// The input map must not be mutated.
const frozenInput = { clears: 1 };
applyClearCounters(frozenInput, { perfect: true });
assert.deepEqual(frozenInput, { clears: 1 });

// ------------------------------------------------------- retroactive policy

// A player who already cleared levels before this feature shipped gets credit
// for the clears their stars prove, and nothing they cannot prove.
const existingSave = {
  ...createDefaultSave(),
  unlocked: 40,
  lastPlayed: 39,
  stars: { 0: 3, 1: 2, 2: 1, 5: 3, 39: 2 },
  endlessBest: 14,
  tutorial: { completed: true, dismissedStep: 9 },
  daily: { lastDate: '2026-12-28', streak: 4, bestScore: 900, history: {} },
};

const derived = deriveCountersFromSave(existingSave);
assert.equal(derived.clears, 5, 'one clear per starred level');
assert.equal(derived.maxLevelCleared, 39, 'the highest starred level index');
assert.equal(derived.tutorialDone, 1, 'a completed tutorial is credited');
assert.equal(derived.endlessBest, 14, 'the Endless best transfers directly');
assert.equal(derived.dailyStreak, 4, 'the current daily streak transfers');
assert.equal(derived.perfectClears, 0, 'perfect clears cannot be inferred and must not be invented');
assert.equal(derived.noPowerClears, 0, 'power-up-free clears cannot be inferred');
assert.equal(derived.maxCombo, 0, 'the best combo cannot be inferred');

// Stars of 0 must not count as a clear.
const zeroStars = deriveCountersFromSave({ ...createDefaultSave(), stars: { 0: 0, 1: 3 } });
assert.equal(zeroStars.clears, 1);

// ------------------------------------------------------- first-use seeding

// On a save that has never tracked counters, the first clear seeds the map from
// the existing progress *and* folds the new clear in.
const first = achievementsAfterClear(existingSave, {
  perfect: true, noPowerup: true, maxCombo: 6, maxLevelCleared: 40, endlessBest: 14, dailyStreak: 4,
});
assert.equal(first.counters.clears, 6, '5 retroactive clears plus this one');
assert.equal(first.counters.maxCombo, 6);
assert.equal(first.counters.endlessBest, 14);
assert.equal(first.counters.dailyStreak, 4);
assert.ok(first.newlyUnlocked.includes('firstClear'));
assert.ok(!first.newlyUnlocked.includes('tenClears'), '6 clears is not 10');
assert.ok(first.newlyUnlocked.includes('tutorialDone'));
assert.ok(first.newlyUnlocked.includes('perfect'));
assert.ok(first.newlyUnlocked.includes('combo5'));
assert.ok(first.newlyUnlocked.includes('endless10'));
assert.ok(!first.newlyUnlocked.includes('noPower'), 'one clean run is not five');
assert.ok(!first.newlyUnlocked.includes('legend'), 'level 41 is not level 100');
assert.ok(first.unlocked.includes('dailyStreak'), 'a 4-day streak meets the 3-day target');

// Once counters exist, the derivation must not run again (it would double count).
const second = achievementsAfterClear(
  { ...existingSave, achievements: { unlocked: first.unlocked, counters: first.counters } },
  { perfect: false, noPowerup: false, maxCombo: 1, maxLevelCleared: 41 },
);
assert.equal(second.counters.clears, 7, 'only the new clear is added, not the retroactive ones again');
assert.deepEqual(second.newlyUnlocked, [], 'nothing new unlocks on an ordinary clear');

// The returned block is a drop-in replacement for save.achievements.
const merged = { ...existingSave, achievements: { unlocked: second.unlocked, counters: second.counters } };
assert.equal(merged.achievements.unlocked.length, first.unlocked.length);
assert.deepEqual(existingSave.achievements, { unlocked: [], counters: {} }, 'the input save must not be mutated');

// ------------------------------------------------------------- save migration

// Phase 6 introduced the achievement block at v6; Phase 7 added consent at v7.
assert.equal(SAVE_VERSION, 7);
const freshSave = createDefaultSave();
assert.deepEqual(freshSave.achievements, { unlocked: [], counters: {} });
assert.deepEqual(freshSave.daily, { lastDate: null, streak: 0, bestScore: 0, history: {} });
assert.deepEqual(freshSave.consent, { analytics: false, crash: false, cloud: false });

const migrated = normalizeSave({ version: 5, unlocked: 20, stars: { 0: 3, 4: 2 }, endlessBest: 3 });
assert.equal(migrated.version, 7);
// A legacy save gains the consent block with every purpose withheld.
assert.deepEqual(migrated.consent, { analytics: false, crash: false, cloud: false });
assert.deepEqual(migrated.achievements, { unlocked: [], counters: {} }, 'a legacy save starts with empty achievement state');
assert.deepEqual(migrated.daily, { lastDate: null, streak: 0, bestScore: 0, history: {} });

// A save written by an older build must still produce a working achievement
// block on the first clear, so existing players are not locked out.
const legacyOutcome = achievementsAfterClear(migrated, { perfect: true, noPowerup: true });
assert.equal(legacyOutcome.counters.clears, 3, '2 starred levels plus this clear');
assert.ok(legacyOutcome.newlyUnlocked.includes('firstClear'));
assert.ok(legacyOutcome.newlyUnlocked.includes('perfect'));

// Corrupt achievement data must be scrubbed, not trusted.
const corrupt = normalizeSave({
  ...freshSave,
  achievements: {
    unlocked: ['firstClear', 'firstClear', '', 42, 'bad id!', 'legend'],
    counters: { clears: 5, 'evil key!': 99, perfectClears: -3 },
  },
});
assert.deepEqual(corrupt.achievements.unlocked, ['firstClear', 'legend'], 'unlocked ids are de-duplicated and validated');
assert.deepEqual(corrupt.achievements.counters, { clears: 5, perfectClears: 0 }, 'invalid counter keys are dropped and negatives clamp to zero');

// --------------------------------------------------------------- integration

// A full first-clear sequence through the real save helpers.
let save = createDefaultSave();
let outcome = achievementsAfterClear(save, { perfect: true, noPowerup: true, maxCombo: 1, maxLevelCleared: 0, tutorialDone: true });
save = { ...save, achievements: { unlocked: outcome.unlocked, counters: outcome.counters } };
assert.ok(outcome.newlyUnlocked.includes('firstClear'));
assert.ok(outcome.newlyUnlocked.includes('tutorialDone'));

outcome = achievementsAfterClear(save, { perfect: false, noPowerup: false, maxCombo: 2, maxLevelCleared: 1 });
save = { ...save, achievements: { unlocked: outcome.unlocked, counters: outcome.counters } };
assert.equal(save.achievements.counters.clears, 2);
assert.deepEqual(outcome.newlyUnlocked, [], 'the second ordinary clear unlocks nothing new');

// Persisting and reloading the achievement block must round-trip exactly.
const reloaded = normalizeSave(JSON.parse(JSON.stringify(save)));
assert.deepEqual(reloaded.achievements, save.achievements);

console.log(`Verified ${ACHIEVEMENTS.length} achievements: catalogue, counter honesty, retroactive seeding and save-v${SAVE_VERSION} migration.`);

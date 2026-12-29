/**
 * Achievements.
 *
 * Achievements are pure functions of a counter map, which keeps them testable
 * and makes the retroactive policy explicit: counters are derived from whatever
 * the save already contains, so a player upgrading from an older version is
 * credited for progress they already made.
 */
export const COUNTER_KEYS = Object.freeze([
  'clears',
  'perfectClears',
  'noPowerClears',
  'tutorialDone',
  'maxCombo',
  'dailyStreak',
  'endlessBest',
  'maxLevelCleared',
]);

export const ACHIEVEMENTS = Object.freeze([
  Object.freeze({
    id: 'firstClear', target: 1, counter: 'clears',
    nameKey: 'achievement.firstClear.name', descKey: 'achievement.firstClear.desc',
  }),
  Object.freeze({
    id: 'tenClears', target: 10, counter: 'clears',
    nameKey: 'achievement.tenClears.name', descKey: 'achievement.tenClears.desc',
  }),
  Object.freeze({
    id: 'tutorialDone', target: 1, counter: 'tutorialDone',
    nameKey: 'achievement.tutorialDone.name', descKey: 'achievement.tutorialDone.desc',
  }),
  Object.freeze({
    id: 'perfect', target: 1, counter: 'perfectClears',
    nameKey: 'achievement.perfect.name', descKey: 'achievement.perfect.desc',
  }),
  Object.freeze({
    id: 'combo5', target: 5, counter: 'maxCombo',
    nameKey: 'achievement.combo5.name', descKey: 'achievement.combo5.desc',
  }),
  Object.freeze({
    id: 'noPower', target: 5, counter: 'noPowerClears',
    nameKey: 'achievement.noPower.name', descKey: 'achievement.noPower.desc',
  }),
  Object.freeze({
    id: 'dailyStreak', target: 3, counter: 'dailyStreak',
    nameKey: 'achievement.dailyStreak.name', descKey: 'achievement.dailyStreak.desc',
  }),
  Object.freeze({
    id: 'endless10', target: 10, counter: 'endlessBest',
    nameKey: 'achievement.endless10.name', descKey: 'achievement.endless10.desc',
  }),
  Object.freeze({
    id: 'legend', target: 99, counter: 'maxLevelCleared',
    nameKey: 'achievement.legend.name', descKey: 'achievement.legend.desc',
  }),
]);

const ACHIEVEMENT_BY_ID = new Map(ACHIEVEMENTS.map(a => [a.id, a]));

export function getAchievement(id) {
  return ACHIEVEMENT_BY_ID.get(id) || null;
}

function counter(counters, key) {
  const value = Number(counters?.[key]);
  return Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
}

/** {current, target, done} for one achievement. */
export function achievementProgress(achievement, counters) {
  const current = counter(counters, achievement.counter);
  return {
    current: Math.min(current, achievement.target),
    raw: current,
    target: achievement.target,
    done: current >= achievement.target,
  };
}

/** Every achievement id that should be unlocked given these counters. */
export function evaluateAchievements(counters) {
  return ACHIEVEMENTS.filter(a => counter(counters, a.counter) >= a.target).map(a => a.id);
}

/** Ids that are newly unlocked relative to an already-unlocked list. */
export function newlyUnlockedIds(counters, unlockedIds) {
  const already = new Set(Array.isArray(unlockedIds) ? unlockedIds : []);
  return evaluateAchievements(counters).filter(id => !already.has(id));
}

/**
 * Retroactive policy.
 *
 * Counters are best-effort reconstructions from an existing save. A player who
 * already cleared levels gets `clears` credit from their star count (stars are
 * only awarded on a clear), `endlessBest` transfers directly, and
 * `maxLevelCleared` is inferred from the highest level with a star.
 * Counters that cannot be inferred (perfect clears, combo, power-up-free runs)
 * start at zero and accrue from now on — inventing them would be a lie.
 */
export function deriveCountersFromSave(save) {
  const stars = save?.stars || {};
  const starLevels = Object.keys(stars)
    .map(key => Number(key))
    .filter(index => Number.isInteger(index) && index >= 0 && Number(stars[index]) > 0);
  const clears = starLevels.length;
  const maxLevelCleared = starLevels.length ? Math.max(...starLevels) : 0;
  const tutorialDone = save?.tutorial?.completed === true ? 1 : 0;
  return {
    clears,
    perfectClears: 0,
    noPowerClears: 0,
    tutorialDone,
    maxCombo: 0,
    dailyStreak: Number(save?.daily?.streak) || 0,
    endlessBest: Number(save?.endlessBest) || 0,
    maxLevelCleared,
  };
}

/** Merge newly observed counters into the saved map, taking the max of each. */
export function mergeCounters(previous, delta) {
  const out = { ...(previous || {}) };
  for (const key of COUNTER_KEYS) {
    const next = counter(out, key);
    const incoming = counter(delta, key);
    if (incoming > next) out[key] = incoming;
  }
  return out;
}

/**
 * Fold one level clear into the counter map.
 *
 * `clears`, `perfectClears` and `noPowerClears` are additive (replays count);
 * the rest are maxima. Additive counters are the reason this is not a plain
 * `mergeCounters` — a max merge would silently drop replays.
 */
export function applyClearCounters(previousCounters, event = {}) {
  const base = { ...(previousCounters || {}) };
  const num = key => {
    const value = Number(base[key]);
    return Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
  };
  return {
    ...base,
    clears: num('clears') + 1,
    perfectClears: num('perfectClears') + (event.perfect ? 1 : 0),
    noPowerClears: num('noPowerClears') + (event.noPowerup ? 1 : 0),
    tutorialDone: Math.max(num('tutorialDone'), event.tutorialDone ? 1 : 0),
    maxCombo: Math.max(num('maxCombo'), Math.floor(Number(event.maxCombo) || 0)),
    maxLevelCleared: Math.max(num('maxLevelCleared'), Math.floor(Number(event.maxLevelCleared) || 0)),
    endlessBest: Math.max(num('endlessBest'), Math.floor(Number(event.endlessBest) || 0)),
    dailyStreak: Math.max(num('dailyStreak'), Math.floor(Number(event.dailyStreak) || 0)),
  };
}

/**
 * One-stop helper for the game loop: given the save and a clear event, return
 * the updated achievement block plus the ids unlocked by this clear.
 *
 * On a save that has never tracked counters, the retroactive derivation seeds
 * the map first, so existing players keep their credit.
 */
export function achievementsAfterClear(save, event = {}) {
  const previous = save?.achievements || {};
  const hasCounters = Object.keys(previous.counters || {}).length > 0;
  const seeded = hasCounters ? previous.counters : deriveCountersFromSave(save);
  const counters = applyClearCounters(seeded, event);
  const unlocked = Array.isArray(previous.unlocked) ? [...previous.unlocked] : [];
  const newly = newlyUnlockedIds(counters, unlocked);
  for (const id of newly) unlocked.push(id);
  return { counters, unlocked, newlyUnlocked: newly };
}

import { generateLevel } from './generator.js';

/**
 * Daily Challenge.
 *
 * One board per calendar day, identical for every player. Determinism comes
 * from hashing the date string into a seed, so no server is involved and the
 * board is reproducible offline.
 *
 * --- Date and timezone rule -------------------------------------------------
 * The "day" is the player's **local calendar date**, formatted as YYYY-MM-DD.
 * Local date is used (not UTC) because a daily challenge that rolls over at
 * 02:00 for one player and 18:00 for another feels broken. The consequence is
 * documented and deliberate: a player who changes timezone may see the board
 * change mid-day, and two players in different timezones may be on different
 * days. Both are acceptable for a single-player puzzle.
 *
 * Every function accepts an injectable `now` (Date or ms) and an optional
 * `timeZone` (IANA name) so tests can pin time exactly.
 */

/** How many days of daily history to keep in the save. */
const HISTORY_LIMIT = 30;

const DATE_SHAPES = ['rect', 'diamond', 'circle', 'heart', 'leaf', 'camel', 'rescue'];

// Narrow silhouettes have far fewer usable cells than a square of the same
// size. The extra rows keep every daily at 15+ interlocked arrows.
const EXTRA_SIZE = { diamond: 2, leaf: 2, heart: 3, camel: 5 };

/** Local (or explicit-timezone) calendar date as YYYY-MM-DD. */
export function dailyDate(now = new Date(), timeZone) {
  // `new Date(null)` silently means the epoch, so a missing clock must be
  // rejected explicitly rather than producing a 1970 board.
  if (now === null || now === undefined || now === '') return null;
  const date = now instanceof Date ? now : new Date(now);
  if (Number.isNaN(date.getTime())) return null;
  if (!timeZone) {
    const year = date.getFullYear();
    const month = `${date.getMonth() + 1}`.padStart(2, '0');
    const day = `${date.getDate()}`.padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
  // en-CA gives YYYY-MM-DD directly and honours the requested zone.
  return new Intl.DateTimeFormat('en-CA', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(date);
}

/** FNV-1a hash of the date string, reduced to a positive 32-bit seed. */
export function dailySeed(dateString) {
  let hash = 2166136261;
  for (let i = 0; i < dateString.length; i++) {
    hash ^= dateString.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) || 1;
}

/** Day-of-week index 0..6 from a YYYY-MM-DD string (UTC-safe parse). */
export function weekdayIndex(dateString) {
  const [y, m, d] = dateString.split('-').map(Number);
  if (!y || !m || !d) return 0;
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

/** Level configuration for a given day. Pure and deterministic. */
export function dailyConfig(dateString) {
  const seed = dailySeed(dateString);
  const shape = DATE_SHAPES[weekdayIndex(dateString) % DATE_SHAPES.length];
  // Difficulty wanders a little day to day so the daily never feels identical.
  const wobble = seed % 5;
  return {
    size: 13 + (seed % 3) + (EXTRA_SIZE[shape] || 0),
    shape,
    target: 22 + wobble * 2,
    difficulty: 0.4 + (seed % 30) / 100,
    label: `Daily · ${dateString}`,
    seed,
    strictMask: true,
    daily: true,
    // The day this board belongs to, so a run that crosses midnight is still
    // recorded against the day it was started.
    date: dateString,
    ...(shape === 'rescue' ? { animal: seed % 2 === 0 ? 'sheep' : 'penguin' } : {}),
  };
}

/** The generated board for a given day. */
export function dailyLevel(dateString) {
  return generateLevel(dailyConfig(dateString));
}

/** Milliseconds until the next local midnight. */
export function msUntilNextDay(now = new Date()) {
  const date = now instanceof Date ? now : new Date(now);
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1, 0, 0, 0, 0);
  return Math.max(0, next.getTime() - date.getTime());
}

/** Coerce a stored number, rejecting NaN and negative values. */
function safeInt(value) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
}

/** True for a well-formed YYYY-MM-DD string. */
export function isValidDateString(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const parsed = new Date(Date.UTC(y, m - 1, d));
  return parsed.getUTCFullYear() === y && parsed.getUTCMonth() === m - 1 && parsed.getUTCDate() === d;
}

export function previousDayOf(dateString) {
  const [y, m, d] = dateString.split('-').map(Number);
  const prev = new Date(Date.UTC(y, m - 1, d));
  prev.setUTCDate(prev.getUTCDate() - 1);
  return prev.toISOString().slice(0, 10);
}

/**
 * Record a daily attempt. Returns a new save; never mutates the input.
 * Only the first attempt of a given day counts, so a player cannot farm the
 * streak by replaying.
 */
export function recordDailyResult(save, dateString, result = {}) {
  const cleared = result.cleared === true;
  const score = Math.max(0, Math.floor(Number(result.score) || 0));
  const stars = Math.min(3, Math.max(0, Math.floor(Number(result.stars) || 0)));
  const moves = Math.max(0, Math.floor(Number(result.moves) || 0));

  const daily = save.daily || { lastDate: null, streak: 0, bestScore: 0, history: {} };
  const alreadyPlayedToday = daily.lastDate === dateString;

  // Only the first attempt of a day counts. A replay returns the save untouched
  // so a player cannot farm the streak or replace a low score with a high one.
  if (alreadyPlayedToday) return save;

  const history = { ...(daily.history || {}) };

  let streak = safeInt(daily.streak);
  if (!alreadyPlayedToday) {
    if (cleared) {
      streak = daily.lastDate === previousDayOf(dateString) ? streak + 1 : 1;
    } else {
      streak = 0;
    }
  }

  history[dateString] = { score, stars, moves, cleared };

  // Keep only the most recent days so the save cannot grow without bound.
  const keys = Object.keys(history).sort();
  if (keys.length > HISTORY_LIMIT) {
    for (const key of keys.slice(0, keys.length - HISTORY_LIMIT)) delete history[key];
  }

  return {
    ...save,
    daily: {
      lastDate: dateString,
      streak,
      bestScore: Math.max(safeInt(daily.bestScore), score),
      history,
    },
  };
}

/** Player-facing daily status. */
export function dailyStatus(save, now = new Date(), timeZone) {
  const dateString = dailyDate(now, timeZone);
  const raw = save?.daily;
  const daily = raw && typeof raw === 'object' ? raw : {};
  const history = daily.history && typeof daily.history === 'object' ? daily.history : {};
  const today = history[dateString] || null;
  // A malformed lastDate is treated as "never played" rather than as a date.
  const lastDate = isValidDateString(daily.lastDate) ? daily.lastDate : null;
  return {
    dateString,
    playedToday: lastDate === dateString,
    today,
    streak: safeInt(daily.streak),
    bestScore: safeInt(daily.bestScore),
    nextInMs: msUntilNextDay(now),
    available: lastDate !== dateString,
  };
}

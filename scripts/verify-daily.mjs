import assert from 'node:assert/strict';
import {
  dailyConfig,
  dailyDate,
  dailyLevel,
  dailySeed,
  dailyStatus,
  msUntilNextDay,
  previousDayOf,
  recordDailyResult,
  weekdayIndex,
} from '../src/game/daily.js';
import { createDefaultSave } from '../src/game/save.js';

/**
 * Daily Challenge verification.
 *
 * The property that matters most is *determinism*: the same local calendar date
 * must produce the same board on every device, with no server and no network.
 * Everything else (streak rules, first-attempt-only scoring, migration) is
 * checked here too so a regression cannot hide behind a passing board test.
 */

// ---------------------------------------------------------------- date rule

assert.equal(dailyDate(new Date('2026-12-28T23:59:00')), '2026-12-28');
assert.equal(dailyDate(new Date('2026-12-29T00:01:00')), '2026-12-29', 'the day rolls over at local midnight');
assert.equal(dailyDate(null), null, 'an invalid date must not produce a board');
assert.equal(dailyDate('not a date'), null);

// Explicit IANA zones must be honoured even when the host runs UTC.
assert.equal(dailyDate(new Date('2026-12-28T23:30:00Z'), 'Asia/Dhaka'), '2026-12-29');
assert.equal(dailyDate(new Date('2026-12-28T23:30:00Z'), 'America/Los_Angeles'), '2026-12-28');

assert.equal(weekdayIndex('2026-12-28'), 1, '2026-12-28 is a Monday');
assert.equal(previousDayOf('2026-12-28'), '2026-12-27');
assert.equal(previousDayOf('2026-01-01'), '2025-12-31', 'the previous day crosses the year boundary');
assert.equal(previousDayOf('2024-03-01'), '2024-02-29', 'leap-day arithmetic');
assert.equal(msUntilNextDay(new Date('2026-12-28T23:00:00')), 3600000);
assert.ok(msUntilNextDay(new Date('2026-12-28T00:00:00')) > 0, 'a full day remains at midnight');

// ------------------------------------------------------------- determinism

const date = '2026-12-28';
const seedA = dailySeed(date);
assert.equal(seedA, dailySeed(date), 'the seed is a pure function of the date');
assert.ok(Number.isInteger(seedA) && seedA > 0, 'the seed must be a positive 32-bit integer');
assert.notEqual(seedA, dailySeed('2026-12-29'), 'different days must not collide');
assert.notEqual(seedA, dailySeed('2026-12-27'));

const configA = dailyConfig(date);
const configB = dailyConfig(date);
assert.deepEqual(configA, configB, 'dailyConfig must be reproducible');
assert.equal(configA.seed, seedA);
assert.ok(configA.size >= 13 && configA.size <= 20, `size stays in the daily band, got ${configA.size}`);
assert.ok(configA.target >= 22, `the daily must be a real puzzle, got ${configA.target}`);
assert.ok(configA.difficulty >= 0.4 && configA.difficulty <= 0.7);
assert.equal(configA.label, `Daily · ${date}`);
assert.equal(configA.daily, true);
assert.ok(configA.shape, 'every day has a board shape');

// Shape follows the weekday, so the daily has a recognisable rhythm.
const shapesByDay = new Map();
for (let d = 21; d <= 28; d++) {
  const day = `2026-12-${`${d}`.padStart(2, '0')}`;
  const cfg = dailyConfig(day);
  const weekday = weekdayIndex(day);
  if (shapesByDay.has(weekday)) {
    assert.equal(cfg.shape, shapesByDay.get(weekday), `weekday ${weekday} must always use the same shape`);
  } else {
    shapesByDay.set(weekday, cfg.shape);
  }
}
assert.ok(shapesByDay.size >= 6, 'the week should exercise several shapes');

// ------------------------------------------------------- board reproducibility

const boardA = dailyLevel(date);
const boardB = dailyLevel(date);
assert.ok(boardA.solvable, 'the daily board must be solvable');
assert.equal(boardA.size, boardB.size);
assert.equal(boardA.arrows.length, boardB.arrows.length, 'a reload must reproduce the same arrow count');
assert.deepEqual(
  boardA.arrows.map(a => ({ id: a.id, dir: a.dir, cells: a.cells })),
  boardB.arrows.map(a => ({ id: a.id, dir: a.dir, cells: a.cells })),
  'a reload must reproduce the same board, cell for cell',
);

// Every weekday shape must yield real winding arrows, never the generator's
// one-cell safety net. Four weeks covers each shape at several sizes/targets.
for (let i = 0; i < 28; i++) {
  const day = new Date(Date.UTC(2026, 11, 28 + i)).toISOString().slice(0, 10);
  const level = dailyLevel(day);
  assert.equal(level.generationStatus, 'generated', `${day} (${level.shape}) fell back to one-cell arrows`);
  assert.ok(level.solvable && level.arrows.length >= 15, `${day} has only ${level.arrows.length} arrows`);
  assert.ok(level.size >= 13 && level.size <= 20, `${day} must stay phone-sized, got ${level.size}`);
  assert.ok(level.arrows.every(arrow => arrow.cells.length >= 3), `${day} contains stub arrows`);
}
assert.equal(configA.date, date, 'a run must know which day it belongs to');

// A different day must be a different board.
const tomorrow = dailyLevel('2026-12-29');
assert.notDeepEqual(
  boardA.arrows.map(a => a.id),
  tomorrow.arrows.map(a => a.id),
  'consecutive days must not share a board',
);

// Offline: the daily module must never touch the network.
const dailySource = await import('node:fs').then(fs => fs.promises.readFile(new URL('../src/game/daily.js', import.meta.url), 'utf8'));
assert.doesNotMatch(dailySource, /\bfetch\s*\(/, 'the daily board must be generated locally');
assert.doesNotMatch(dailySource, /https?:\/\//, 'no external URL may be needed for the daily');

// ------------------------------------------------------------- save defaults

const fresh = createDefaultSave();
assert.deepEqual(fresh.daily, { lastDate: null, streak: 0, bestScore: 0, history: {} });
assert.deepEqual(fresh.achievements, { unlocked: [], counters: {} });
assert.equal(fresh.locale, 'en');

// ---------------------------------------------------------- streak behaviour

// A fresh save with no daily history: the first clear starts a streak at 1.
const afterFirst = recordDailyResult(fresh, date, { cleared: true, score: 1200, stars: 3, moves: 40 });
assert.equal(afterFirst.daily.lastDate, date);
assert.equal(afterFirst.daily.streak, 1);
assert.equal(afterFirst.daily.bestScore, 1200);
assert.deepEqual(afterFirst.daily.history[date], { score: 1200, stars: 3, moves: 40, cleared: true });
assert.equal(fresh.daily.lastDate, null, 'recording a result must not mutate the input save');

// Consecutive days extend the streak.
const afterSecond = recordDailyResult(afterFirst, '2026-12-29', { cleared: true, score: 900, stars: 2, moves: 51 });
assert.equal(afterSecond.daily.streak, 2);
assert.equal(afterSecond.daily.bestScore, 1200, 'the best score keeps the higher value');
assert.equal(afterSecond.daily.history['2026-12-28'].score, 1200, 'earlier history is preserved');

// A missed day resets the streak to 1 rather than continuing it.
const afterGap = recordDailyResult(afterSecond, '2026-12-31', { cleared: true, score: 500, stars: 1, moves: 70 });
assert.equal(afterGap.daily.streak, 1, 'a gap in days must reset the streak');

// A failed attempt breaks the streak.
const afterFail = recordDailyResult(afterFirst, '2026-12-29', { cleared: false, score: 0, stars: 0, moves: 0 });
assert.equal(afterFail.daily.streak, 0, 'failing the daily resets the streak');
assert.equal(afterFail.daily.history['2026-12-29'].cleared, false);

// Only the first attempt of a day counts: replaying cannot farm the streak.
const replay = recordDailyResult(afterFirst, date, { cleared: true, score: 99999, stars: 3, moves: 10 });
assert.equal(replay.daily.streak, 1, 'a same-day replay must not extend the streak');
assert.equal(replay.daily.bestScore, 1200, 'a same-day replay must not overwrite the recorded score');
assert.deepEqual(replay.daily.history[date], { score: 1200, stars: 3, moves: 40, cleared: true });

// ------------------------------------------------------------- daily status

const status = dailyStatus(afterSecond, new Date('2026-12-29T12:00:00'));
assert.equal(status.dateString, '2026-12-29');
assert.equal(status.playedToday, true);
assert.equal(status.available, false, 'today is already played, so the board is closed');
assert.equal(status.streak, 2);
assert.equal(status.bestScore, 1200);
assert.ok(status.nextInMs > 0);

const nextDayStatus = dailyStatus(afterSecond, new Date('2026-12-30T12:00:00'));
assert.equal(nextDayStatus.playedToday, false);
assert.equal(nextDayStatus.available, true, 'a new day opens a new board');
assert.equal(nextDayStatus.streak, 2, 'the streak persists until the next attempt');

// ---------------------------------------------------- stale progress handling

// A save written by an older version has no `daily` block at all.
const legacySave = { unlocked: 12, stars: { 0: 3 }, lastPlayed: 5 };
const legacyStatus = dailyStatus(legacySave, new Date('2026-12-28T09:00:00'));
assert.equal(legacyStatus.playedToday, false);
assert.equal(legacyStatus.streak, 0);
assert.equal(legacyStatus.bestScore, 0);

const legacyResult = recordDailyResult(legacySave, '2026-12-28', { cleared: true, score: 700, stars: 3, moves: 33 });
assert.equal(legacyResult.daily.streak, 1, 'a legacy save must accept its first daily result');
assert.equal(legacyResult.unlocked, 12, 'campaign progress must survive a daily result');

// A save whose lastDate is in the future (clock skew) must not extend the streak.
const skewed = { ...fresh, daily: { lastDate: '2027-01-01', streak: 9, bestScore: 4000, history: {} } };
const skewResult = recordDailyResult(skewed, date, { cleared: true, score: 100, stars: 1, moves: 80 });
assert.equal(skewResult.daily.streak, 1, 'a future lastDate must not chain onto the old streak');

// Corrupt daily data must be normalised away rather than crashing the menu.
const corrupt = { ...fresh, daily: { lastDate: 'not-a-date', streak: 'x', bestScore: null, history: 'nope' } };
const corruptStatus = dailyStatus(corrupt, new Date('2026-12-28T09:00:00'));
assert.equal(corruptStatus.playedToday, false);
assert.equal(corruptStatus.streak, 0);
const corruptResult = recordDailyResult(corrupt, '2026-12-28', { cleared: true, score: 10, stars: 1, moves: 5 });
assert.equal(corruptResult.daily.streak, 1);

// History is capped so the save cannot grow without bound.
let capped = fresh;
for (let i = 0; i < 60; i++) {
  const day = new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10);
  capped = recordDailyResult(capped, day, { cleared: true, score: i, stars: 1, moves: 10 });
}
assert.ok(Object.keys(capped.daily.history).length <= 30, 'daily history must be capped at 30 entries');

console.log('Verified daily determinism, local-date rule, streak/first-attempt rules, offline generation and stale-save handling.');

import assert from 'node:assert/strict';
import {
  LEVELS,
  checkRay,
  generateLevel,
  getMask,
  isCageCell,
  rayCells,
  validateLevel,
  endlessConfig,
} from '../src/game/generator.js';

assert.equal(LEVELS.length, 100, 'campaign should contain 100 levels');
assert.ok(LEVELS.every(level => level.tutorial !== true), 'the campaign should use generated puzzles, not the optional tutorial');
assert.ok(LEVELS[0].target >= 20 && LEVELS[0].target <= 26, 'Level 1 should be a dense 20-26 arrow puzzle');
assert.ok(LEVELS[10].target >= 15, 'the campaign should keep ramping after the starter chapter');
assert.ok(LEVELS.every(level => level.size <= 26), 'campaign boards should remain mobile-friendly');
assert.ok(LEVELS.every((level, index) => index === 0 || level.size >= LEVELS[index - 1].size), 'board size should not decrease');

let totalArrows = 0;
let totalMs = 0;
let starterCounts = [];
const tierStats = new Map();
for (let index = 0; index < LEVELS.length; index++) {
  const config = LEVELS[index];
  const started = performance.now();
  const level = generateLevel(config);
  const elapsed = performance.now() - started;
  totalMs += elapsed;
  const tier = config.label.split(' · ')[0];
  const stats = tierStats.get(tier) || { count: 0, worstMs: 0 };
  stats.count += 1;
  stats.worstMs = Math.max(stats.worstMs, elapsed);
  tierStats.set(tier, stats);
  const label = `level ${index + 1}`;
  assert.equal(level.solvable, true, `${label} should be solvable`);
  assert.notEqual(level.generationStatus, 'failed', `${label} should not fail generation`);
  const validation = level.eraserRequired ? { valid: true, errors: [] } : validateLevel(level);
  assert.equal(validation.valid, true, `${label}: ${validation.errors.join(', ')}`);
  const minimum = Math.min(config.target, Math.max(3, Math.floor(config.target * 0.6)));
  assert.ok(level.arrows.length >= minimum, `${label} did not meet its minimum arrow target`);
  if (index < 10) {
    assert.ok(level.arrows.length >= 20 && level.arrows.length <= 40, `${label} should start with 20-40 arrows, got ${level.arrows.length}`);
    starterCounts.push(level.arrows.length);
  }

  const active = new Set(level.activeCells.map(([r, c]) => r * level.size + c));
  const occupied = new Set();
  for (const arrow of level.arrows) {
    const head = arrow.cells[arrow.cells.length - 1];
    const ownCells = new Set(arrow.cells.map(([r, c]) => r * level.size + c));
    for (const [r, c] of rayCells(head, arrow.dir, level.size)) {
      assert.equal(ownCells.has(r * level.size + c), false, `${label} has a self-blocking ray`);
      const allowedEraserRay = level.eraserRequired && level.solution[0] === arrow.id;
      if (isCageCell(level.cage, r, c)) assert.equal(allowedEraserRay, true, `${label} has an unexpected ray crossing the rescue cage`);
    }
    for (const [r, c] of arrow.cells) {
      const cellKey = r * level.size + c;
      assert.equal(active.has(cellKey), true, `${label} has an arrow outside its mask`);
      assert.equal(occupied.has(cellKey), false, `${label} has overlapping arrows`);
      occupied.add(cellKey);
    }
  }
  totalArrows += level.arrows.length;
}

assert.ok(starterCounts.every((count, index) => index === 0 || count >= starterCounts[index - 1]), `starter arrow counts should ramp: ${starterCounts.join(', ')}`);

// Campaign seeds must reproduce the same board.
for (const index of [0, 9, 49, 99]) {
  assert.deepEqual(generateLevel(LEVELS[index]), generateLevel(LEVELS[index]), `level ${index + 1} should be deterministic`);
}

// The cage is a real blocker for both the generator and the live ray rules.
const rescueMask = getMask('rescue', 10);
const cageRay = checkRay(
  { id: 999, cells: [[2, 4]], dir: 1 },
  new Map(),
  10,
  { cage: rescueMask.cage },
);
assert.equal(cageRay.free, false);
assert.equal(cageRay.blocker.cage, true);

// A ray that intersects its own body is explicitly rejected, even when the
// caller supplies an empty occupancy map (no precomputed own-cell Set).
const selfBlock = checkRay(
  { id: 998, cells: [[0, 0], [1, 0], [1, 1]], dir: 2 },
  new Map(),
  3,
);
assert.equal(selfBlock.free, false);
assert.equal(selfBlock.blocker.self, true);
assert.deepEqual(selfBlock.blocker, { r: 1, c: 0, arrowId: 998, self: true });

// Invalid geometry must be rejected rather than reaching the game UI.
const overlapping = {
  size: 5,
  cage: null,
  arrows: [
    { id: 1, cells: [[0, 0]], dir: 0 },
    { id: 2, cells: [[0, 0]], dir: 0 },
  ],
};
assert.equal(validateLevel(overlapping).valid, false);
const duplicateIds = {
  size: 5,
  cage: null,
  arrows: [
    { id: 1, cells: [[0, 0]], dir: 0 },
    { id: 1, cells: [[1, 1]], dir: 0 },
  ],
};
assert.equal(validateLevel(duplicateIds).valid, false);

// The safety net must still return a playable board for impossible targets.
const fallback = generateLevel({ size: 3, target: 100, seed: 1 });
assert.equal(fallback.generationStatus, 'fallback');
assert.equal(fallback.solvable, true);
assert.equal(validateLevel(fallback).valid, true);

// Endless configs are replayable when a seed is supplied.
for (const n of [1, 2, 9, 10, 16, 18, 25, 40]) {
  const config = endlessConfig(n, 12345);
  assert.deepEqual(config, endlessConfig(n, 12345));
  const level = generateLevel(config);
  assert.equal(level.solvable, true, `endless ${n} should be solvable`);
  assert.equal(level.generationStatus, 'generated', `endless ${n} fell back to one-cell arrows`);
  assert.equal(validateLevel(level).valid, true, `endless ${n} should be valid`);
}

const tierTiming = [...tierStats].map(([tier, stats]) => `${tier}: ${Math.round(stats.worstMs)}ms worst/${stats.count} levels`).join(', ');
console.log(`Verified ${LEVELS.length} campaign levels (starter ramp ${starterCounts.join(', ')} arrows) and 4 endless samples (${totalArrows} arrows, ${Math.round(totalMs)}ms generation).`);
console.log(`Worst-case generation by tier — ${tierTiming}.`);

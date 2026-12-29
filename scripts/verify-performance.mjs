import assert from 'node:assert/strict';
import { LEVELS, generateLevel, buildOccupancyGrid, buildOccupied, checkRay } from '../src/game/generator.js';
import { fitView } from '../src/hooks/useBoardView.js';
import { CELL } from '../src/game/constants.js';

/**
 * Phase 5 performance verification.
 *
 * Measures what actually costs money on a real device — generation time, the
 * static SVG node count of the worst board, heap growth across a full campaign
 * pass, fit maths on small viewports, and behaviour under rapid random tapping.
 * Budgets live in PERFORMANCE_BUDGET.md and are deliberately generous so the
 * suite catches regressions rather than noise.
 */
const BUDGET = {
  worstLevelMs: 200,
  worstStaticNodes: 400,
  campaignTotalMs: 3000,
  campaignHeapMb: 64,
  stressTapsPerLevel: 400,
  stressLevels: 12,
};

// ---------------------------------------------------------------- node count
// Mirrors the elements GameScreen actually mounts for a board:
//   DotGrid (1 cached path) + per arrow (shaft path, head polygon, hit path)
//   + rescue cage (frame, 4 rivets, fixed bars, hinge line, door bars, animal)
function staticNodeCount(level) {
  let nodes = 1; // cached dot path
  nodes += level.arrows.length * 3;
  if (level.cage) {
    const w = (level.cage.c1 - level.cage.c0 + 1) * CELL;
    const bars = Math.max(0, Math.floor((w - 16) / 13));
    nodes += 1 /* frame */ + 4 /* rivets */ + bars + 1 /* hinge */ + 15 /* animal */;
  }
  return nodes;
}

// ---------------------------------------------------------------- generation
const heapBefore = process.memoryUsage().heapUsed;
let totalMs = 0;
let worstTime = { level: 0, ms: 0 };
let worstNodes = { level: 0, nodes: 0, arrows: 0, size: 0 };

for (let i = 0; i < LEVELS.length; i++) {
  const started = performance.now();
  const level = generateLevel(LEVELS[i]);
  let ms = performance.now() - started;
  // One slow sample can be another process taking the CPU. Generation is
  // deterministic, so code that is really over budget is slow every time.
  for (let retry = 0; retry < 2 && ms >= BUDGET.worstLevelMs; retry++) {
    const again = performance.now();
    generateLevel(LEVELS[i]);
    ms = Math.min(ms, performance.now() - again);
  }
  totalMs += ms;
  const nodes = staticNodeCount(level);
  if (ms > worstTime.ms) worstTime = { level: i + 1, ms };
  if (nodes > worstNodes.nodes) {
    worstNodes = { level: i + 1, nodes, arrows: level.arrows.length, size: level.size };
  }
  assert.equal(level.solvable, true, `level ${i + 1} should be solvable while profiling`);
}
const heapGrowthMb = (process.memoryUsage().heapUsed - heapBefore) / 1048576;

assert.ok(worstTime.ms < BUDGET.worstLevelMs,
  `worst level ${worstTime.level} took ${worstTime.ms.toFixed(0)}ms (budget ${BUDGET.worstLevelMs}ms)`);
assert.ok(worstNodes.nodes <= BUDGET.worstStaticNodes,
  `level ${worstNodes.level} renders ~${worstNodes.nodes} static SVG nodes (budget ${BUDGET.worstStaticNodes})`);
assert.ok(totalMs < BUDGET.campaignTotalMs,
  `full campaign generation took ${totalMs.toFixed(0)}ms (budget ${BUDGET.campaignTotalMs}ms)`);
assert.ok(heapGrowthMb < BUDGET.campaignHeapMb,
  `campaign heap growth ${heapGrowthMb.toFixed(1)}MB (budget ${BUDGET.campaignHeapMb}MB)`);

// ------------------------------------------------------------------ fit maths
// The largest board (Level 100) must still fit every supported viewport with a
// positive margin, and the translate must never push it off-screen.
const biggest = generateLevel(LEVELS[LEVELS.length - 1]);
const boardPx = biggest.size * CELL;
const VIEWPORTS = [
  [320, 480], [360, 640], [390, 844], [412, 915], [430, 932],
  [768, 1024], [834, 1194], [1280, 800], [1440, 900],
];
for (const [w, h] of VIEWPORTS) {
  const view = fitView(w, h, boardPx);
  assert.ok(view, `fitView should resolve for ${w}x${h}`);
  assert.ok(view.scale > 0 && Number.isFinite(view.scale), `${w}x${h} scale should be positive`);
  const renderedW = boardPx * view.scale;
  const renderedH = boardPx * view.scale;
  assert.ok(renderedW <= w + 0.5, `${w}x${h}: board width ${renderedW.toFixed(1)} should fit ${w}`);
  assert.ok(renderedH <= h + 0.5, `${w}x${h}: board height ${renderedH.toFixed(1)} should fit ${h}`);
  assert.ok(view.tx >= -0.5 && view.ty >= -0.5, `${w}x${h}: translation should not push the board off-screen`);
  assert.ok(view.tx <= w && view.ty <= h, `${w}x${h}: translation should stay inside the viewport`);
}
// Degenerate inputs must return null rather than NaN transforms.
assert.equal(fitView(0, 0, boardPx), null);
assert.equal(fitView(390, 844, 0), null);

// ------------------------------------------------------------- tap stress
// Deterministic PRNG so a failure is reproducible.
function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const STRESS_LEVELS = [0, 1, 9, 10, 29, 39, 58, 69, 79, 89, 99, 100].filter(i => i < LEVELS.length);
const SEEDS = 3;
let perfectTaps = 0;
let blockedTaps = 0;

/**
 * Runs one board under a scripted tap policy and asserts the invariants the
 * live game must hold after every single tap.
 */
function play(level, policy, random) {
  let arrows = level.arrows.map(a => ({ ...a }));
  let hearts = 3;
  let combo = 0;
  let removed = 0;
  let taps = 0;

  for (let i = 0; i < 5000; i++) {
    if (!arrows.length || hearts <= 0) break;
    const occupied = buildOccupancyGrid(arrows, level.size) || buildOccupied(arrows, level.size);
    const candidates = arrows.map(a => ({ arrow: a, free: checkRay(a, occupied, level.size, { cage: level.cage }).free }));
    const pool = policy === 'free' ? candidates.filter(c => c.free) : candidates.filter(c => !c.free);
    if (!pool.length) break;
    const pick = pool[Math.floor(random() * pool.length)];
    taps++;

    if (pick.free) {
      arrows = arrows.filter(a => a.id !== pick.arrow.id);
      combo++;
      removed++;
    } else {
      hearts--;
      combo = 0;
    }

    // Invariants that must hold after every single tap, no matter how chaotic.
    const seen = new Set();
    for (const a of arrows) {
      for (const [r, c] of a.cells) {
        const key = `${r},${c}`;
        assert.ok(!seen.has(key), `level ${level.size}: duplicate cell ${key} after ${taps} taps`);
        seen.add(key);
        assert.ok(r >= 0 && r < level.size && c >= 0 && c < level.size, 'cell out of bounds');
      }
    }
    assert.equal(removed, level.arrows.length - arrows.length, 'removal count must match remaining arrows');
    assert.ok(hearts >= 0 && hearts <= 3, 'hearts must stay within 0..3');
    assert.ok(combo >= 0, 'combo must never go negative');
  }
  assert.equal(removed + arrows.length, level.arrows.length, 'no arrow may be lost or duplicated');
  return { taps, hearts, cleared: arrows.length === 0 };
}

for (const index of STRESS_LEVELS) {
  const level = generateLevel(LEVELS[index]);

  // A player who only ever taps free arrows must be able to clear the board.
  for (let seed = 0; seed < SEEDS; seed++) {
    const result = play(level, 'free', mulberry32(1234 + index * 7 + seed));
    perfectTaps += result.taps;
    assert.equal(result.cleared, true,
      `level ${index + 1}: tapping only free arrows should clear the board (seed ${seed})`);
    assert.equal(result.hearts, 3, 'a perfect player never loses a heart');
    assert.equal(result.taps, level.arrows.length, 'clearing should take exactly one tap per arrow');
  }

  // A player who only ever taps blocked arrows must lose exactly three hearts
  // and then be locked out — never below zero, never an infinite loop.
  // Some boards (the single-arrow tutorial) have no blocked arrow at all, so
  // that case is skipped rather than asserted.
  const initialOccupied = buildOccupancyGrid(level.arrows, level.size) || buildOccupied(level.arrows, level.size);
  const hasBlocked = level.arrows.some(a => !checkRay(a, initialOccupied, level.size, { cage: level.cage }).free);
  if (hasBlocked) {
    const blocked = play(level, 'blocked', mulberry32(4321 + index));
    blockedTaps += blocked.taps;
    assert.equal(blocked.hearts, 0, 'repeated blocked taps should end at zero hearts');
    assert.equal(blocked.taps, 3, 'three hearts means exactly three blocked taps are possible');
    assert.equal(blocked.cleared, false, 'the board must not clear from blocked taps alone');
  }
}

console.log(`Verified performance: worst level L${worstTime.level} ${worstTime.ms.toFixed(0)}ms, `
  + `worst board ~${worstNodes.nodes} static SVG nodes (L${worstNodes.level}), `
  + `campaign ${totalMs.toFixed(0)}ms / ${heapGrowthMb.toFixed(1)}MB heap, `
  + `${VIEWPORTS.length} viewport fits, ${perfectTaps} perfect-player taps and ${blockedTaps} blocked taps across ${STRESS_LEVELS.length} boards.`);

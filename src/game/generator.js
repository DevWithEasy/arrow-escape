// ============================================================
// Arrow Escape — Solvability-Guaranteed Level Generator
// Reverse-Order DAG Placement + Topological Peel Verification
// ============================================================

export const DIRS = [
  { dr: -1, dc: 0, name: 'UP' },
  { dr: 1, dc: 0, name: 'DOWN' },
  { dr: 0, dc: -1, name: 'LEFT' },
  { dr: 0, dc: 1, name: 'RIGHT' },
];

export const PALETTE = [
  '#fb7185', '#fb923c', '#fbbf24', '#a3e635', '#34d399', '#2dd4bf',
  '#22d3ee', '#38bdf8', '#60a5fa', '#a78bfa', '#f472b6', '#f87171',
  '#4ade80', '#facc15', '#c084fc', '#fda4af',
];

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const key = (r, c, n) => r * n + c;

// The rescue cage is a solid obstacle. Inactive shape cells are open space:
// arrows may leave a shaped board through them, but may never cross the cage.
export function isCageCell(cage, r, c) {
  return Boolean(cage && r >= cage.r0 && r <= cage.r1 && c >= cage.c0 && c <= cage.c1);
}

// ---------- Shape Masks ----------
export function getMask(shape, size) {
  const active = new Set();
  const cells = [];
  let cage = null;
  const cx = (size - 1) / 2, cy = (size - 1) / 2;
  const add = (r, c) => { if (r >= 0 && r < size && c >= 0 && c < size) { const k = key(r, c, size); if (!active.has(k)) { active.add(k); cells.push([r, c]); } } };

  if (shape === 'rescue') {
    const cageSize = size >= 16 ? 5 : 4;
    const c0 = Math.floor((size - cageSize) / 2), r0 = Math.floor((size - cageSize) / 2);
    cage = { r0, c0, r1: r0 + cageSize - 1, c1: c0 + cageSize - 1 };
    for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) {
      if (r >= cage.r0 && r <= cage.r1 && c >= cage.c0 && c <= cage.c1) continue;
      add(r, c);
    }
    return { active, cells, cage };
  }

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const dx = c - cx, dy = r - cy;
      const nx = dx / (size / 2), ny = dy / (size / 2);
      let inside = false;
      switch (shape) {
        case 'rect': inside = true; break;
        case 'circle': inside = (dx * dx + dy * dy) <= Math.pow(size / 2 - 0.35, 2); break;
        case 'diamond': inside = Math.abs(dx) + Math.abs(dy) <= size / 2 - 0.4; break;
        case 'heart': {
          // Heart = two top lobes (circles) + bottom triangle, in normalized coords (ny down)
          const inCirc = (ccx, ccy, rr) => (nx - ccx) ** 2 + (ny - ccy) ** 2 <= rr * rr;
          const inTri = (() => {
            const [x1, y1, x2, y2, x3, y3] = [-0.64, -0.18, 0.64, -0.18, 0, 0.98];
            const sign = (px, py, ax, ay, bx, by) => (px - bx) * (ay - by) - (ax - bx) * (py - by);
            const d1 = sign(nx, ny, x1, y1, x2, y2), d2 = sign(nx, ny, x2, y2, x3, y3), d3 = sign(nx, ny, x3, y3, x1, y1);
            const neg = (d1 < -1e-9) || (d2 < -1e-9) || (d3 < -1e-9), pos = (d1 > 1e-9) || (d2 > 1e-9) || (d3 > 1e-9);
            return !(neg && pos);
          })();
          inside = inCirc(-0.33, -0.40, 0.37) || inCirc(0.33, -0.40, 0.37) || inTri;
          break;
        }
        case 'leaf': {
          // Rotated ellipse (leaf / fruit)
          const cos = Math.cos(-0.6), sin = Math.sin(-0.6);
          const lx = dx * cos - dy * sin, ly = dx * sin + dy * cos;
          inside = (lx * lx) / Math.pow(size * 0.52, 2) + (ly * ly) / Math.pow(size * 0.30, 2) <= 1;
          break;
        }
        case 'camel': {
          // Side-view camel silhouette: body + hump + neck/head + 4 legs + tail (normalized)
          const X = (c / size), Y = (r / size);
          const inEllipse = (ex, ey, rx, ry) => ((X - ex) ** 2) / (rx * rx) + ((Y - ey) ** 2) / (ry * ry) <= 1;
          const inRect = (x0, y0, x1, y1) => X >= x0 && X <= x1 && Y >= y0 && Y <= y1;
          inside =
            inEllipse(0.48, 0.52, 0.30, 0.16) ||      // body
            inEllipse(0.46, 0.36, 0.13, 0.10) ||      // hump
            inEllipse(0.78, 0.34, 0.10, 0.13) ||      // neck/head mass
            inRect(0.72, 0.24, 0.86, 0.46) ||         // neck
            inEllipse(0.88, 0.27, 0.08, 0.07) ||      // head
            inRect(0.30, 0.62, 0.37, 0.92) ||         // front legs
            inRect(0.40, 0.62, 0.47, 0.92) ||
            inRect(0.55, 0.62, 0.62, 0.92) ||         // back legs
            inRect(0.65, 0.62, 0.72, 0.92) ||
            inRect(0.16, 0.38, 0.21, 0.62);           // tail
          break;
        }
        default: inside = true;
      }
      if (inside) add(r, c);
    }
  }
  // Safety: if a fancy mask produced too few cells, fall back to rect
  if (cells.length < size * 2) {
    active.clear(); cells.length = 0;
    for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) add(r, c);
  }
  return { active, cells, cage };
}

// ---------- Ray casting ----------
export function rayCells(head, dirIdx, size) {
  const { dr, dc } = DIRS[dirIdx];
  const out = [];
  let r = head[0] + dr, c = head[1] + dc;
  while (r >= 0 && r < size && c >= 0 && c < size) { out.push([r, c]); r += dr; c += dc; }
  return out;
}

// Returns { free, blocker: {r,c,arrowId,cage?,self?} | null }.
// `options.cage` makes the rescue cage a solid ray blocker. Other inactive
// shape cells intentionally remain open exit space; this rule is shared by
// generation, solving and the live game so they cannot disagree.
const arrowRayCache = new WeakMap();

function getArrowRay(arrow, size) {
  const head = arrow.cells[arrow.cells.length - 1];
  const signature = `${head[0]}:${head[1]}:${arrow.dir}:${size}`;
  let entry = arrowRayCache.get(arrow);
  if (!entry || entry.signature !== signature) {
    entry = { signature, cells: rayCells(head, arrow.dir, size) };
    arrowRayCache.set(arrow, entry);
  }
  return entry.cells;
}

function occupiedAt(occupied, cellKey) {
  if (typeof occupied.get === 'function') return occupied.get(cellKey);
  const value = occupied[cellKey];
  return value === -1 ? undefined : value;
}

// Typed arrays are substantially cheaper than rebuilding Map/Set objects in
// solver and hint loops. Invalid/overlapping input falls back to the Map path.
export function buildOccupancyGrid(arrows, size) {
  if (!Number.isInteger(size) || size <= 0) return null;
  const grid = new Int32Array(size * size);
  grid.fill(-1);
  for (const arrow of arrows) {
    if (!Number.isInteger(arrow.id) || arrow.id < 0) return null;
    for (const [r, c] of arrow.cells) {
      if (!Number.isInteger(r) || !Number.isInteger(c) || r < 0 || r >= size || c < 0 || c >= size) return null;
      const cellKey = key(r, c, size);
      if (grid[cellKey] !== -1) return null;
      grid[cellKey] = arrow.id;
    }
  }
  return grid;
}

function checkRayInternal(arrow, occupied, size, cage, ownKeys = null) {
  for (const [r, c] of getArrowRay(arrow, size)) {
    const k = key(r, c, size);
    if (isCageCell(cage, r, c)) return { free: false, blocker: { r, c, arrowId: null, cage: true } };
    // The public single-arrow API scans its small cell list, avoiding a Set
    // allocation on every tap. Bulk solver/hint loops supply reusable keys.
    let isOwnCell = ownKeys ? ownKeys.has(k) : false;
    if (!ownKeys) {
      for (const [ownR, ownC] of arrow.cells) {
        if (ownR === r && ownC === c) { isOwnCell = true; break; }
      }
    }
    if (isOwnCell) return { free: false, blocker: { r, c, arrowId: arrow.id, self: true } };
    const occ = occupiedAt(occupied, k);
    if (occ !== undefined && occ !== arrow.id) return { free: false, blocker: { r, c, arrowId: occ } };
  }
  return { free: true, blocker: null };
}

export function checkRay(arrow, occupied, size, options = {}) {
  return checkRayInternal(arrow, occupied, size, options.cage || null);
}

export function buildOccupied(arrows, size) {
  const m = new Map();
  for (const a of arrows) for (const [r, c] of a.cells) m.set(key(r, c, size), a.id);
  return m;
}

// ---------- Topological peel solver ----------
export function solvePeel(arrows, size, options = {}) {
  const remaining = [...arrows];
  const order = [];
  const grid = buildOccupancyGrid(remaining, size);
  const ownKeys = remaining.map(arrow => new Set(arrow.cells.map(([r, c]) => key(r, c, size))));
  let guard = 0;
  while (remaining.length && guard++ < 10000) {
    const occ = grid || buildOccupied(remaining, size);
    const idx = remaining.findIndex((a, index) => checkRayInternal(a, occ, size, options.cage, ownKeys[index]).free);
    if (idx === -1) return { solvable: false, order };
    const [removed] = remaining.splice(idx, 1);
    ownKeys.splice(idx, 1);
    order.push(removed.id);
    if (grid) for (const [r, c] of removed.cells) grid[key(r, c, size)] = -1;
  }
  return { solvable: remaining.length === 0, order };
}

export function findFreeArrows(arrows, size, options = {}) {
  const grid = buildOccupancyGrid(arrows, size);
  const occ = grid || buildOccupied(arrows, size);
  const ownKeys = arrows.map(arrow => new Set(arrow.cells.map(([r, c]) => key(r, c, size))));
  return arrows.filter((arrow, index) => checkRayInternal(arrow, occ, size, options.cage || null, ownKeys[index]).free);
}

// ---------- Candidate path generation ----------
// Long, winding, maze-like arrows (like the reference "Arrow Go" board):
// serpentine self-avoiding walks with straight-run bias + wall-hugging so
// paths pack densely and fill ~90% of the board instead of leaving gaps.
// Directions that do not lead straight off the shape. The cage counts as inward.
function getInwardDirs(cellKey, size, active, cage) {
  const r = Math.floor(cellKey / size), c = cellKey % size;
  const out = [];
  for (let d = 0; d < 4; d++) {
    const nr = r + DIRS[d].dr, nc = c + DIRS[d].dc;
    const outside = nr < 0 || nr >= size || nc < 0 || nc >= size;
    const cageCell = !outside && isCageCell(cage, nr, nc);
    if (!outside && (cageCell || active.has(key(nr, nc, size)))) out.push(d);
  }
  return out;
}

// Everything candidates share while a board is being filled. Cell directions
// and rays never change, so they are computed once; occupancy is updated per
// placement instead of being rebuilt for every random attempt.
function createCandidateContext(active, size, cage, target = 10) {
  const inwardByCell = new Array(size * size);
  // 1 = on the board and unoccupied. The path walk probes this many thousands
  // of times per level, where a typed array is much cheaper than hash lookups.
  const open = new Uint8Array(size * size);
  for (const k of active) {
    open[k] = 1;
    inwardByCell[k] = getInwardDirs(k, size, active, cage);
  }
  return {
    active, size, cage, target, inwardByCell, open,
    emptyCells: [...active],
    raysByCell: new Array(size * size), // cell -> indexes of rays crossing it
    rayKeys: [],
    rayIsFree: [],
    // Exit corridors of already-placed arrows that are still free. Higher
    // difficulty placements aim their heads into these corridors, so the new
    // body closes an open exit instead of leaving many arrows free on move 1.
    freeRayCells: [],
  };
}

function placeInContext(context, arrow) {
  const { size, open, raysByCell, rayKeys, rayIsFree } = context;
  for (const [r, c] of arrow.cells) {
    const k = key(r, c, size);
    open[k] = 0;
    for (const index of raysByCell[k] || []) rayIsFree[index] = false;
  }
  // A placed arrow's own ray is clear by construction (see genCandidate).
  const index = rayKeys.length;
  const keys = getArrowRay(arrow, size).map(([r, c]) => key(r, c, size));
  for (const k of keys) (raysByCell[k] ||= []).push(index);
  rayKeys.push(keys);
  rayIsFree.push(true);
  context.emptyCells = context.emptyCells.filter(k => open[k]);
  context.freeRayCells = rayKeys
    .map((ray, i) => (rayIsFree[i] ? ray.filter(k => open[k]) : []))
    .filter(ray => ray.length > 0);
}

function genCandidate(rng, occupied, difficulty, context, strictMask) {
  const { size, active, cage, target, emptyCells, freeRayCells, inwardByCell, raysByCell, rayIsFree, open } = context;
  if (!emptyCells.length) return null;
  const d01 = Math.max(0, Math.min(1, difficulty || 0));
  // Lock existing free exit corridors aggressively so very few arrows are
  // free on move 1 and every board forms a deep dependency chain.
  let headKey = emptyCells[Math.floor(rng() * emptyCells.length)];
  if (freeRayCells.length && rng() < 0.34 + 0.58 * d01) {
    const ray = freeRayCells[Math.floor(rng() * freeRayCells.length)];
    headKey = ray[Math.floor(rng() * ray.length)];
  }
  const hr = Math.floor(headKey / size), hc = headKey % size;
  const inward = inwardByCell[headKey] || getInwardDirs(headKey, size, active, cage);
  const dir = (inward.length && rng() < 0.90 + 0.09 * d01)
    ? inward[Math.floor(rng() * inward.length)]
    : Math.floor(rng() * 4);

  // Longer, tighter coiled bodies weave around neighbours and intercept more
  // exit rays, capped by board capacity so dense masks stay cleanly solvable.
  let minL, maxL;
  if (size <= 10) { minL = 3; maxL = 6; }
  else if (size <= 14) { minL = 4; maxL = 7; }
  else if (size <= 18) { minL = 4; maxL = 8; }
  else if (size <= 22) { minL = 4; maxL = 9; }
  else { minL = 4; maxL = 9; }
  const lenScale = 0.97 + 0.08 * d01;
  const avgCapacity = Math.max(3, Math.floor((active.size * 0.86) / Math.max(1, target || 10)));
  minL = Math.max(3, Math.min(avgCapacity, Math.round(minL * lenScale)));
  maxL = Math.max(minL, Math.min(avgCapacity + 2, Math.round(maxL * lenScale)));
  let targetLen = minL + Math.floor(rng() * (maxL - minL + 1));
  targetLen = Math.min(targetLen, emptyCells.length);
  if (targetLen < 3) return null;

  // Serpentine walk backwards from head (tail grows from head)
  const path = [[hr, hc]]; // head first
  const inPath = [headKey]; // at most a dozen cells, so a scan beats a Set
  let cr = hr, cc = hc, prevDir = -1;
  for (let step = 1; step < targetLen; step++) {
    let bestOption = null;
    let secondOption = null;
    for (let d = 0; d < 4; d++) {
      // Grow backward directly behind the head so its final tangent always
      // matches its exit direction (never a sideways, glued-on triangle).
      if (step === 1 && d !== (dir ^ 1)) continue;
      if (prevDir !== -1 && d === (prevDir ^ 1)) continue; // no immediate backtrack
      const nr = cr + DIRS[d].dr, nc = cc + DIRS[d].dc;
      if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue;
      const nk = key(nr, nc, size);
      if (!open[nk] || inPath.includes(nk)) continue;
      let score = rng() * 1.5;
      // Favor tight right-angle turns so arrows coil around neighbours like a
      // knot instead of forming easy-to-scan straight sticks.
      if (d === prevDir) score += 0.35 - 2.4 * d01;
      else if (prevDir !== -1) score += 2.65 + 1.55 * d01;
      // Prefer stepping onto cells that block still-free exit corridors.
      const stepRays = raysByCell[nk];
      if (stepRays) {
        for (let ri = 0; ri < stepRays.length; ri++) {
          if (rayIsFree[stepRays[ri]]) {
            score += 2.4 + 2.8 * d01;
            break;
          }
        }
      }
      // Wall-hugging: prefer cells whose neighbours are walls / taken / own body.
      // This packs paths tightly like a maze and avoids orphan empty cells.
      let wall = 0;
      for (let nd = 0; nd < 4; nd++) {
        const wr = nr + DIRS[nd].dr, wc = nc + DIRS[nd].dc;
        if (wr < 0 || wr >= size || wc < 0 || wc >= size) { wall++; continue; }
        const wk = key(wr, wc, size);
        if (!open[wk] || inPath.includes(wk)) wall++;
      }
      score += wall * (1.6 + 0.45 * d01);
      const option = { d, nr, nc, score };
      // Stable top-two selection is equivalent to the old descending sort for
      // choosing the best or runner-up, without sorting every tiny option list.
      if (!bestOption || score > bestOption.score) {
        secondOption = bestOption;
        bestOption = option;
      } else if (!secondOption || score > secondOption.score) {
        secondOption = option;
      }
    }
    if (!bestOption) break;
    // Mostly take the best tangled move, occasionally runner-up for variety
    const pick = (secondOption && rng() < 0.22 - 0.08 * d01) ? secondOption : bestOption;
    path.push([pick.nr, pick.nc]); inPath.push(key(pick.nr, pick.nc, size));
    cr = pick.nr; cc = pick.nc; prevDir = pick.d;
  }
  if (path.length < Math.min(3, targetLen)) return null;
  // Exit corridors cross open space outside a shaped mask, so a head aimed
  // into one can land off the board and invalidate the whole level.
  if (strictMask && !active.has(headKey)) return null;
  const cells = [...path].reverse(); // tail -> head
  const candidate = { cells, dir };

  // Reject if own body sits directly in front of the head (self-block forever)
  const { dr, dc } = DIRS[dir];
  const frontR = hr + dr, frontC = hc + dc;
  if (frontR >= 0 && frontR < size && frontC >= 0 && frontC < size && inPath.includes(key(frontR, frontC, size))) return null;

  // CRITICAL (Step B): forward ray must NOT intersect an already-placed
  // arrow, its own body, or the solid rescue cage.
  let rayLen = 0;
  for (let r = frontR, c = frontC; r >= 0 && r < size && c >= 0 && c < size; r += dr, c += dc) {
    const k = key(r, c, size);
    if (isCageCell(cage, r, c) || occupied.has(k) || inPath.includes(k)) return null;
    rayLen++;
  }

  // Score: strongly penalize shallow edge exits, reward deep inward rays and
  // closing currently open exit corridors so very few arrows are free on move 1.
  const edgePenalty = rayLen === 0 ? -(22 + 24 * d01) : rayLen === 1 ? -(11 + 11 * d01) : 0;
  let score = rng() * 0.4 + cells.length * (0.45 + 0.35 * d01) + rayLen * (0.75 + 1.45 * d01) + edgePenalty;
  score += Math.min(hr, hc, size - 1 - hr, size - 1 - hc) * 0.45 * d01;
  const crossed = new Set();
  for (const cellKey of inPath) {
    for (const index of raysByCell[cellKey] || []) crossed.add(index);
  }
  // Closing an available exit creates a real ordering decision, rather than
  // merely adding another blocker to an already blocked arrow. Summed in
  // placement order so scores (and therefore seeded boards) stay reproducible.
  for (const index of [...crossed].sort((a, b) => a - b)) {
    score += rayIsFree[index] ? 85 + 175 * d01 : 6 + 4 * d01;
  }
  return { candidate, score };
}

// ---------- Main generator ----------
// Validate both geometry and solvability before a level reaches the UI.
export function validateLevel(level) {
  const errors = [];
  if (!level || !Number.isInteger(level.size) || level.size <= 0 || !Array.isArray(level.arrows)) {
    return { valid: false, errors: ['Invalid level structure'], solution: [] };
  }
  if (!level.arrows.length) errors.push('Level has no arrows');
  const occupied = new Map();
  const arrowIds = new Set();
  const active = Array.isArray(level.activeCells)
    ? new Set(level.activeCells.map(([r, c]) => key(r, c, level.size)))
    : null;
  level.arrows.forEach((arrow, index) => {
    if (!arrow || !Array.isArray(arrow.cells) || !arrow.cells.length || !Number.isInteger(arrow.dir) || arrow.dir < 0 || arrow.dir > 3) {
      errors.push(`Invalid arrow ${index + 1}`);
      return;
    }
    const arrowId = arrow.id ?? index + 1;
    if (arrowIds.has(arrowId)) errors.push(`Duplicate arrow ID ${arrowId}`);
    arrowIds.add(arrowId);
    for (const cell of arrow.cells) {
      if (!Array.isArray(cell) || cell.length !== 2 || !cell.every(Number.isInteger)) {
        errors.push(`Invalid cell in arrow ${index + 1}`);
        continue;
      }
      const [r, c] = cell;
      if (r < 0 || r >= level.size || c < 0 || c >= level.size) {
        errors.push(`Out-of-bounds cell in arrow ${index + 1}`);
        continue;
      }
      const k = key(r, c, level.size);
      if (isCageCell(level.cage, r, c)) errors.push(`Arrow inside cage at ${r},${c}`);
      if (active && !active.has(k)) errors.push(`Arrow outside mask at ${r},${c}`);
      if (occupied.has(k)) errors.push(`Overlapping cell ${r},${c}`);
      occupied.set(k, arrowId);
    }
  });
  if (errors.length) return { valid: false, errors, solution: [] };
  const check = solvePeel(level.arrows, level.size, { cage: level.cage || null });
  if (!check.solvable) errors.push('Level is not solvable');
  return { valid: errors.length === 0, errors, solution: check.order };
}

// Fewest winding arrows that still make a real board. A mask that saturates
// below its requested target is accepted from here up; anything smaller is
// left to the one-cell safety net below.
const MIN_WINDING_ARROWS = 8;

// A deterministic, playable safety net. One-cell arrows are placed in reverse
// order with a clear ray, so the result remains solvable even when the regular
// winding-path generator cannot meet its target on a dense mask.
function createFallbackLevel({ size, shape, activeCells, cage, target, seed }) {
  const rng = mulberry32((seed >>> 0) + 911);
  const cells = [...activeCells];
  for (let i = cells.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [cells[i], cells[j]] = [cells[j], cells[i]];
  }
  const occupied = new Map();
  const arrows = [];
  const desired = Math.max(1, Math.min(target, cells.length));
  for (const [r, c] of cells) {
    if (arrows.length >= desired) break;
    const dirs = [0, 1, 2, 3];
    for (let i = dirs.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [dirs[i], dirs[j]] = [dirs[j], dirs[i]];
    }
    for (const dir of dirs) {
      const arrow = { id: arrows.length + 1, cells: [[r, c]], dir, color: PALETTE[arrows.length % PALETTE.length] };
      if (!checkRay(arrow, occupied, size, { cage }).free) continue;
      arrows.push(arrow);
      occupied.set(key(r, c, size), arrow.id);
      break;
    }
  }
  const check = solvePeel(arrows, size, { cage });
  const solvable = arrows.length > 0 && check.solvable;
  return {
    size, shape, arrows, cage, activeCells, solvable, solution: check.order,
    generationStatus: solvable ? 'fallback' : 'failed',
    requestedTarget: target, actualTarget: arrows.length,
  };
}

// `strictMask` rejects off-mask heads up front instead of discarding the whole
// attempt during validation. Daily and Endless need it; the campaign leaves it
// off because its 100 seeds were tuned without it and would yield new boards.
export function generateLevel({ size, shape = 'rect', target = 10, seed = 1, handcrafted = null, difficulty = 0, allowEraser = false, strictMask = false }) {
  const { active, cells: activeCells, cage } = getMask(shape, size);

  if (handcrafted) {
    const arrows = handcrafted.map((h, i) => ({
      id: i + 1,
      cells: h.cells,
      dir: h.dir,
      color: PALETTE[i % PALETTE.length],
    }));
    const level = { size, shape, arrows, cage, activeCells };
    let validation = validateLevel(level);
    let eraserRequired = false;
    // A handcrafted tutorial may deliberately require one Eraser use. Geometry
    // and IDs must still be valid; only the ordinary no-power-up peel may fail.
    if (!validation.valid && allowEraser && validation.errors.length === 1 && validation.errors[0] === 'Level is not solvable') {
      for (const arrow of arrows) {
        const remaining = arrows.filter(candidate => candidate.id !== arrow.id);
        const check = solvePeel(remaining, size, { cage });
        if (check.solvable) {
          validation = { valid: true, solution: [arrow.id, ...check.order] };
          eraserRequired = true;
          break;
        }
      }
    }
    return {
      ...level, solvable: validation.valid, solution: validation.solution,
      generationStatus: validation.valid ? 'handcrafted' : 'invalid',
      eraserRequired,
      requestedTarget: target, actualTarget: arrows.length,
    };
  }

  // Outer retries with different seeds if verification ever fails.
  let fullest = null;
  for (let attempt = 0; attempt < 6; attempt++) {
    const rng = mulberry32(seed + attempt * 7919);
    const occupied = new Map(); // key -> arrowId
    const arrows = [];
    let id = 1;
    let placements = 0;
    const maxPlacements = target * 14 + 180;

    let failStreak = 0;
    const context = createCandidateContext(active, size, cage, target);
    while (arrows.length < target && placements < maxPlacements) {
      placements++;
      let best = null;
      const tries = (occupied.size / active.size > 0.50 ? 62 : 34)
        + Math.round(28 * Math.max(0, Math.min(1, difficulty || 0))); // search harder as board fills / difficulty rises
      for (let t = 0; t < tries; t++) {
        const cand = genCandidate(rng, occupied, difficulty, context, strictMask);
        if (cand && (!best || cand.score > best.score)) best = cand;
      }
      if (!best) { if (++failStreak > 70) break; continue; }
      failStreak = 0;
      const arrowId = id++;
      const arrow = { id: arrowId, cells: best.candidate.cells, dir: best.candidate.dir, color: PALETTE[(arrowId - 1) % PALETTE.length] };
      arrows.push(arrow);
      for (const [r, c] of arrow.cells) occupied.set(key(r, c, size), arrow.id);
      placeInContext(context, arrow);
    }

    // Step C: validate geometry and topological peel before accepting a level.
    const level = { size, shape, arrows, cage, activeCells };
    const validation = validateLevel(level);
    const minimum = Math.min(target, Math.max(3, Math.floor(target * 0.6)));
    if (validation.valid && arrows.length >= minimum) {
      return {
        ...level, solvable: true, solution: validation.solution,
        generationStatus: 'generated', requestedTarget: target, actualTarget: arrows.length,
      };
    }
    if (validation.valid && arrows.length > (fullest?.arrows.length || 0)) {
      fullest = { ...level, solution: validation.solution };
    }
    if (attempt === 5) {
      // Small or narrow masks can fill up before reaching the target. The
      // fullest winding board is still a real puzzle, so prefer it to a
      // scatter of one-cell arrows.
      if (fullest && fullest.arrows.length >= Math.min(target, MIN_WINDING_ARROWS)) {
        return {
          ...fullest, solvable: true,
          generationStatus: 'generated', requestedTarget: target, actualTarget: fullest.arrows.length,
        };
      }
      // Never silently return an unsolvable/soft-locking best-effort board.
      return createFallbackLevel({ size, shape, activeCells, cage, target, seed: seed + attempt * 7919 });
    }
  }
  return {
    size, shape, arrows: [], cage, activeCells, solvable: false, solution: [],
    generationStatus: 'failed', requestedTarget: target, actualTarget: 0,
  };
}

// Campaign configuration is precomputed separately so importing the generator
// does not run shape-mask generation for all 100 levels. Re-export it here for
// existing generator consumers while UI/save modules import the table directly.
export { LEVELS } from './levelConfigs.js';

export function endlessConfig(n, seed = Date.now()) {
  const size = Math.min(12 + Math.floor(n / 2), 26);
  const shapes = ['rect', 'circle', 'diamond', 'heart', 'leaf', 'rect', 'camel'];
  const shape = shapes[(n - 1) % shapes.length];
  const maskFactor = shape === 'rect' ? 1 : shape === 'circle' ? 0.78 : shape === 'leaf' ? 0.58 : shape === 'diamond' ? 0.5 : shape === 'heart' ? 0.45 : 0.36;
  const density = Math.min(0.14 + n * 0.004, 0.21);
  const target = Math.max(12, Math.round(size * size * maskFactor * density));
  return {
    size, shape, target, label: `Endless ${n}`,
    difficulty: Math.max(0.68, Math.min(1, 0.68 + (n - 1) / 30)),
    seed: (Number(seed) % 100000 || 0) + n * 131,
    strictMask: true,
  };
}

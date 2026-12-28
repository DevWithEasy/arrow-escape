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
  '#ef4444', '#f97316', '#f59e0b', '#84cc16', '#22c55e', '#14b8a6',
  '#06b6d4', '#3b82f6', '#6366f1', '#8b5cf6', '#ec4899', '#f43f5e',
  '#0ea5e9', '#10b981', '#eab308', '#a855f7',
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

// Returns { free, blocker: {r,c,arrowId} | null }
export function checkRay(arrow, occupied, size) {
  const head = arrow.cells[arrow.cells.length - 1];
  const own = new Set(arrow.cells.map(([r, c]) => key(r, c, size)));
  for (const [r, c] of rayCells(head, arrow.dir, size)) {
    const k = key(r, c, size);
    if (own.has(k)) return { free: false, blocker: { r, c, arrowId: arrow.id, self: true } };
    const occ = occupied.get(k);
    if (occ !== undefined && occ !== arrow.id) return { free: false, blocker: { r, c, arrowId: occ } };
  }
  return { free: true, blocker: null };
}

export function buildOccupied(arrows, size) {
  const m = new Map();
  for (const a of arrows) for (const [r, c] of a.cells) m.set(key(r, c, size), a.id);
  return m;
}

// ---------- Topological peel solver ----------
export function solvePeel(arrows, size) {
  const remaining = [...arrows];
  const order = [];
  let guard = 0;
  while (remaining.length && guard++ < 10000) {
    const occ = buildOccupied(remaining, size);
    const idx = remaining.findIndex(a => checkRay(a, occ, size).free);
    if (idx === -1) return { solvable: false, order };
    order.push(remaining[idx].id);
    remaining.splice(idx, 1);
  }
  return { solvable: remaining.length === 0, order };
}

export function findFreeArrows(arrows, size) {
  const occ = buildOccupied(arrows, size);
  return arrows.filter(a => checkRay(a, occ, size).free);
}

// ---------- Candidate path generation ----------
// Long, winding, maze-like arrows (like the reference "Arrow Go" board):
// serpentine self-avoiding walks with straight-run bias + wall-hugging so
// paths pack densely and fill ~90% of the board instead of leaving gaps.
function genCandidate(rng, size, active, occupied, placedArrows, difficulty = 0) {
  const emptyCells = [];
  for (const k of active) if (!occupied.has(k)) emptyCells.push(k);
  if (!emptyCells.length) return null;
  // Bias heads toward the shape boundary (like the reference board, where
  // most arrowheads sit near an edge pointing outward). An outward-pointing
  // edge head has a near-zero ray, so the clear-ray constraint stays easy
  // to satisfy late in placement and the board fills much denser.
  const outwardDirsFor = (r, c) => {
    const out = [];
    for (let d = 0; d < 4; d++) {
      const nr = r + DIRS[d].dr, nc = c + DIRS[d].dc;
      if (nr < 0 || nr >= size || nc < 0 || nc >= size || !active.has(key(nr, nc, size))) out.push(d);
    }
    return out;
  };
  let headKey;
  if (rng() < 0.12) {
    const edge = emptyCells.filter(k => outwardDirsFor(Math.floor(k / size), k % size).length > 0);
    headKey = (edge.length ? edge : emptyCells)[Math.floor(rng() * (edge.length ? edge.length : emptyCells.length))];
  } else {
    headKey = emptyCells[Math.floor(rng() * emptyCells.length)];
  }
  const hr = Math.floor(headKey / size), hc = headKey % size;
  const outward = outwardDirsFor(hr, hc);
  const dir = (outward.length && rng() < 0.2) ? outward[Math.floor(rng() * outward.length)] : Math.floor(rng() * 4);

  // Long winding length, scaled with board size (tutorial stays short)
  let minL, maxL;
  if (size <= 7) { minL = 3; maxL = 5; }
  else if (size <= 10) { minL = 5; maxL = 8; }
  else if (size <= 14) { minL = 7; maxL = 11; }
  else if (size <= 18) { minL = 9; maxL = 14; }
  else { minL = 10; maxL = 16; }
  let targetLen = minL + Math.floor(rng() * (maxL - minL + 1));
  if (difficulty > 0) targetLen = Math.max(3, Math.round(targetLen * 0.62));
  targetLen = Math.min(targetLen, emptyCells.length);
  if (targetLen < 3) return null;

  // Serpentine walk backwards from head (tail grows from head)
  const path = [[hr, hc]]; // head first
  const inPath = new Set([headKey]);
  let cr = hr, cc = hc, prevDir = -1;
  for (let step = 1; step < targetLen; step++) {
    const options = [];
    for (let d = 0; d < 4; d++) {
      // Grow backward directly behind the head so its final tangent always
      // matches its exit direction (never a sideways, glued-on triangle).
      if (step === 1 && d !== (dir ^ 1)) continue;
      if (prevDir !== -1 && d === (prevDir ^ 1)) continue; // no immediate backtrack
      const nr = cr + DIRS[d].dr, nc = cc + DIRS[d].dc;
      if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue;
      const nk = key(nr, nc, size);
      if (!active.has(nk) || occupied.has(nk) || inPath.has(nk)) continue;
      let score = rng() * 2;
      if (d === prevDir) score += 2.6; // straight run -> long serpentine stretches
      else if (prevDir !== -1) score += 0.7; // gentle turn bias
      // Wall-hugging: prefer cells whose neighbours are walls / taken / own body.
      // This packs paths tightly like a maze and avoids orphan empty cells.
      let wall = 0;
      for (let nd = 0; nd < 4; nd++) {
        const wr = nr + DIRS[nd].dr, wc = nc + DIRS[nd].dc;
        if (wr < 0 || wr >= size || wc < 0 || wc >= size) { wall++; continue; }
        const wk = key(wr, wc, size);
        if (!active.has(wk) || occupied.has(wk) || inPath.has(wk)) wall++;
      }
      score += wall * 1.25;
      options.push({ d, nr, nc, score });
    }
    if (!options.length) break;
    options.sort((a, b) => b.score - a.score);
    // Mostly take the best move, sometimes the runner-up for variety
    const pick = (options.length > 1 && rng() < 0.28) ? options[1] : options[0];
    path.push([pick.nr, pick.nc]); inPath.add(key(pick.nr, pick.nc, size));
    cr = pick.nr; cc = pick.nc; prevDir = pick.d;
  }
  if (path.length < Math.min(3, targetLen)) return null;
  const cells = [...path].reverse(); // tail -> head
  const candidate = { cells, dir };

  // Reject if own body sits directly in front of the head (self-block forever)
  const { dr, dc } = DIRS[dir];
  const frontK = key(hr + dr, hc + dc, size);
  if (inPath.has(frontK)) return null;

  // CRITICAL (Step B): forward ray must NOT intersect any already-placed arrow
  for (const [r, c] of rayCells([hr, hc], dir, size)) {
    if (occupied.has(key(r, c, size)) || inPath.has(key(r, c, size))) return null;
  }

  // Score: prefer paths that cross forward rays of earlier arrows (deep interlocking)
  // + prefer short rays (edge heads) so dense filling stays possible late in placement
  const rayLen = rayCells([hr, hc], dir, size).length;
  let score = rng() * 0.5 + cells.length * 0.15 + rayLen * 0.65;
  for (const prev of placedArrows) {
    const prevHead = prev.cells[prev.cells.length - 1];
    const prevRay = new Set(rayCells(prevHead, prev.dir, size).map(([r, c]) => key(r, c, size)));
    if (cells.some(([r, c]) => prevRay.has(key(r, c, size)))) {
      // Closing an available exit creates a real ordering decision, rather
      // than merely adding another blocker to an already blocked arrow.
      const wasFree = ![...prevRay].some(k => occupied.has(k));
      score += wasFree ? 18 : 3;
    }
  }
  return { candidate, score };
}

// ---------- Main generator ----------
export function generateLevel({ size, shape = 'rect', target = 10, seed = 1, handcrafted = null, difficulty = 0 }) {
  const { active, cells: activeCells, cage } = getMask(shape, size);

  if (handcrafted) {
    const arrows = handcrafted.map((h, i) => ({
      id: i + 1,
      cells: h.cells,
      dir: h.dir,
      color: PALETTE[i % PALETTE.length],
    }));
    const check = solvePeel(arrows, size);
    return { size, shape, arrows, cage, activeCells, solvable: check.solvable, solution: check.order };
  }

  // Outer retries with different seeds if verification ever fails
  for (let attempt = 0; attempt < 6; attempt++) {
    const rng = mulberry32(seed + attempt * 7919);
    const occupied = new Map(); // key -> arrowId
    const arrows = [];
    let id = 1;
    let placements = 0;
    const maxPlacements = target * 10 + 120;

    let failStreak = 0;
    while (arrows.length < target && placements < maxPlacements) {
      placements++;
      let best = null;
      const tries = occupied.size / active.size > 0.55 ? 55 : 30; // search harder as board fills
      for (let t = 0; t < tries; t++) {
        const cand = genCandidate(rng, size, active, occupied, arrows, difficulty);
        if (cand && (!best || cand.score > best.score)) best = cand;
      }
      if (!best) { if (++failStreak > 50) break; continue; }
      failStreak = 0;
      const arrow = { id: id++, cells: best.candidate.cells, dir: best.candidate.dir, color: PALETTE[(id - 1) % PALETTE.length] };
      arrows.push(arrow);
      for (const [r, c] of arrow.cells) occupied.set(key(r, c, size), arrow.id);
    }

    // Step C: topological peel verification — 100% must peel off
    const check = solvePeel(arrows, size);
    if (check.solvable && arrows.length >= Math.min(target, Math.max(3, Math.floor(target * 0.6)))) {
      return { size, shape, arrows, cage, activeCells, solvable: true, solution: check.order };
    }
    if (attempt === 5) {
      // Last resort: return best effort (construction guarantees solvability, so this is a safety net)
      return { size, shape, arrows, cage, activeCells, solvable: check.solvable, solution: check.order };
    }
  }
  return { size, shape, arrows: [], cage, activeCells, solvable: false, solution: [] };
}

// 100 seeded stages: increasing active area, arrow count, and interlocking.
// Shaped stages grow enough to compensate for their cut-away cells.
export const LEVELS = Array.from({ length: 100 }, (_, i) => {
  const n = i + 1;
  const shapes = ['rect', 'rect', 'circle', 'rect', 'diamond', 'heart', 'rect', 'leaf', 'camel', 'rescue'];
  const shape = shapes[i % shapes.length];
  const desiredCells = 100 + i * 10;
  let size = 10;
  while (size < 58 && getMask(shape, size).active.size < desiredCells) size++;
  const target = 18 + Math.floor(i * 1.55);
  const titles = { rect: 'Tangle', circle: 'Orbit', diamond: 'Gemstone', heart: 'Heart Knot', leaf: 'Wild Leaf', camel: 'Camel Maze', rescue: 'Animal Rescue' };
  const tier = n <= 10 ? 'Challenger' : n <= 30 ? 'Tricky' : n <= 60 ? 'Expert' : n <= 85 ? 'Master' : 'Legend';
  return {
    size, shape, target, difficulty: n,
    label: `${tier} · ${titles[shape]}`,
    seed: 101 + n * 7919,
    ...(shape === 'rescue' ? { animal: Math.floor(n / 10) % 2 ? 'sheep' : 'penguin' } : {}),
  };
});

export function endlessConfig(n) {
  const size = Math.min(9 + Math.floor(n / 2), 22);
  const shapes = ['rect', 'circle', 'diamond', 'heart', 'leaf', 'rect', 'camel'];
  const shape = shapes[(n - 1) % shapes.length];
  const target = Math.min(8 + n * 2, Math.floor(size * size * 0.085));
  return { size, shape, target, label: `Endless ${n}`, seed: (Date.now() % 100000) + n * 131 };
}

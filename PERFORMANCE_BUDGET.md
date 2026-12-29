# Arrow Escape — Performance budget

Measured from a production build (`npm run build`) on the Phase 4 codebase.
Re-measure after any dependency, asset or large refactor change and update this
file; the budget is only useful if the numbers are real.

## Bundle budget

| Asset | Raw | Gzip | Budget (gzip) | Notes |
|---|---:|---:|---:|---|
| `index-*.js` (app) | 316.83 kB | 99.13 kB | 110 kB | React + game + UI |
| `index-*.css` | 31.75 kB | 7.66 kB | 10 kB | Tailwind + tokens + animations |
| `levelGenerator.worker-*.js` | 17.29 kB | — | 25 kB raw | **Lazy**: only boards ≥ 22×22 |
| `index.html` | 0.74 kB | 0.43 kB | 1 kB | |
| `registerSW.js` | 0.13 kB | — | 1 kB | |
| `manifest.json` | 0.56 kB | 0.30 kB | 1 kB | |
| Icons (3 files) | 13.39 kB | — | 20 kB raw | 192px, 512px, SVG |
| **Precache total** | **401.75 kB** | — | **500 kB** | 13 entries |

The worker chunk is the main lever: it is only requested when a board is large
enough to need off-main-thread generation, so the common small-board path never
pays for it.

## Media assets

**Zero.** There are no image, audio or video assets beyond the three PWA icons.

- Chapter backgrounds are CSS gradients plus one cached SVG dot path.
- Arrows, the rescue cage, sheep and penguin are inline SVG.
- All sound effects and all music are synthesised at runtime by
  `src/game/audio.js` (see `AUDIO_LICENSE.md`).

This is why the precache is small and why offline play has no asset-fetch
failure mode: there is nothing to fetch.

## Runtime budget

Measured by `scripts/verify-performance.mjs` (run as `npm run test:perf`, and as
part of `npm test`). The suite asserts these budgets, so a regression fails the
build rather than being noticed later.

| Metric | Measured | Budget | Margin |
|---|---:|---:|---:|
| Worst single-level generation | ~58 ms (Level 100, 26×26) | 200 ms | 3.4× |
| Worst board static SVG nodes | ~275 (Level 100, 79 arrows) | 400 | 1.5× |
| Full campaign generation (100 levels) | ~1.36 s | 3.0 s | 2.2× |
| Heap growth across a full campaign pass | ~17.5 MB | 64 MB | 3.7× |

| Interaction | Target | Verified by |
|---|---|---|
| Arrow tap → visual response | < 16 ms (one frame) | direct DOM commit, no layout read |
| Drag / pinch | 60 fps | transform-only, `translate3d`, single commit at gesture end |
| Wheel zoom | ≤ 1 commit per animation frame | rAF-throttled |
| Music scheduler drift | < 350 ms lookahead | 90 ms tick, 350 ms horizon |
| Board fit | fits 320×480 → 1440×900 with positive margin | `verify-performance.mjs` (9 viewports) |
| Rapid tapping | no duplicate cells, no lost arrows, hearts stay 0–3 | `verify-performance.mjs` (1170 taps) |

The tap stress runs two policies across 12 boards: a perfect player who only
taps free arrows must clear every board in exactly one tap per arrow, and a
player who only taps blocked arrows must lose exactly three hearts and stop.

## Rendering rules that keep the budget

1. **One composited layer for the board.** `.board-transform` uses `will-change:
   transform`; gestures never touch layout.
2. **Expensive hit paths are hidden during gestures.** `.board-gesturing
   .arrow-hit { display: none }` — transparent hit geometry is the expensive
   part of a large SVG, and it is not needed mid-drag.
3. **The dot grid is a single path.** Hundreds of `<circle>` nodes collapse into
   one cached `<path>` (`DotGrid`), built once per `activeCells` change.
4. **Arrow geometry is cached** in a `WeakMap` keyed by the arrow object.
5. **Board sections are memoised** (`React.memo` on `DotGrid`, `SightLines`,
   `RescueCage`, `ArrowShape`).
6. **No layout reads during a single-pointer drag.** The container is measured
   only for pinch/zoom entry.
7. **Run-scoped timers.** Every timeout is registered with `useRunTimers` and
   invalidated on level change, so a stale callback cannot mutate a new board.

## Animation rules

- Animate `transform` and `opacity` only; never `width`, `height`, `top`, `left`
  or `filter` on a large element.
- `filter: drop-shadow` is allowed on small SVG groups (hint glow, focus ring)
  but not on the board container.
- Under `prefers-reduced-motion`, decorative loops are removed entirely rather
  than shortened, which also removes their compositing cost.
- Confetti is 90 absolutely-positioned divs with CSS animation; it is mounted
  only for the completion modal and unmounted immediately after.

## How to re-measure

```bash
npm run build          # prints raw + gzip per chunk
npm run test:levels    # prints per-tier worst-case generation time
npm run test:pwa       # asserts the emitted offline worker chunk
```

If a chunk exceeds its gzip budget, the fix is usually one of:

- move a rarely used module behind a dynamic `import()` (the worker already is);
- drop a dependency rather than shim it;
- reduce SVG node count before adding more CSS.

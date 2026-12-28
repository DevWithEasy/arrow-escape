# Arrow Escape — Puzzle Escape

A complete, polished, mobile-first puzzle game web app (React + Tailwind CSS + SVG).

## Run it
```bash
npm install
npm run dev      # dev server (live preview)
npm run build    # production build into dist/
```

## How it works
- **Board & arrows:** 2D grid of non-overlapping, multi-segment bent arrows rendered as smooth rounded SVG paths (`strokeLinecap/Linejoin="round"`) with triangular heads pointing UP/DOWN/LEFT/RIGHT.
- **Ray-casting:** tapping an arrow casts a ray from its head to the grid edge. Clear → green glow, whoosh (Web Audio), slide-out animation. Blocked → red flash, shake, red ✕ at the collision cell, "Wrong Click!" toast, error thud, −1 of 3 hearts. 0 hearts → Out of Hearts modal (Retry / Revive). Clearing all → confetti + Level Complete modal with stars.
- **Solvability-guaranteed generator** (`src/game/generator.js`):
  1. *Shape masking* — rect, circle, diamond, heart, leaf/fruit, camel silhouette, and Animal Rescue (central cage with a sheep/penguin that is freed on completion).
  2. *Reverse-order DAG placement* — arrows are placed last-to-exit first; each new arrow's forward ray must be clear of all previously placed arrows, and candidates that cross earlier arrows' rays are preferred for deep interlocking.
  3. *Topological peel verification* — a solver repeatedly peels unblocked arrows; a level is only accepted if 100% peels off. The same solver powers Hint/Wand live.
- **20 levels** (4-arrow tutorial → dense 22×22) + **Endless Procedural Mode**.
- **Zoom & pan:** mouse-wheel, pinch, drag-to-pan, zoom buttons, fit-to-screen — with drag-vs-tap disambiguation so panning never triggers accidental clicks.
- **Power-ups:** Hint (solver + pan/pulse), Eraser (remove any arrow), Magic Wand (auto-clears 3 free arrows), Guide/Ruler (dashed sightlines + grid). Counts persist in `localStorage` along with unlocked level, stars, sound, and endless best.
- **Sound:** fully synthesized with the Web Audio API — clicks, whooshes, error thuds, wand sparkles, win chimes. Zero audio files.

## Files
- `src/App.jsx` — entire UI: HUD, SVG board, zoom/pan, modals, menu, animals, confetti
- `src/game/generator.js` — masks, ray-casting, solver, generator, level table
- `src/game/audio.js` — Web Audio synth engine
- `src/index.css` — Tailwind + all keyframe animations

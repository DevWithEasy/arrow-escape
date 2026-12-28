# Arrow Escape — Puzzle Escape

A mobile-first puzzle game built with React, Tailwind CSS and SVG.

## Run it
```bash
npm install
npm run dev      # dev server (live preview)
npm test         # levels, worker, economy, save, SSR and DOM interaction checks
npm run test:pwa # production build + manifest/service-worker verification
npm run build    # production build into dist/
```

## How it works
- **Board & arrows:** a 2D grid of non-overlapping, multi-segment bent arrows rendered as smooth rounded SVG paths with triangular heads pointing UP/DOWN/LEFT/RIGHT.
- **Ray-casting:** tapping an arrow casts a ray from its head to the grid edge. Clear → green glow, whoosh, slide-out animation. Blocked → red flash, shake, collision marker, −1 of 3 hearts. The rescue cage is a solid blocker; inactive cells outside a shaped mask are open exit space.
- **Validated generator:** reverse-order placement, topological peel verification, geometry/overlap checks and deterministic seeds. A playable fallback is used if the regular generator cannot produce a valid board.
- **100 campaign levels + Endless:** the first five levels are short tutorials. Campaign boards grow to a mobile-friendly maximum of 24×24, with a normalized difficulty curve and replayable seeds.
- **Zoom & pan:** mouse-wheel, pinch, drag-to-pan, zoom buttons and fit-to-screen. A compact zoom-percentage/Fit indicator appears whenever the board is zoomed in, including on mobile. Drag detection uses total displacement so slow drags do not become accidental taps.
- **Rendering performance:** arrow geometry is cached, SVG board sections are memoized, and drag/pinch transforms update through refs before one commit at gesture end. The generator reuses placed-arrow ray keys and per-placement candidate context, and uses typed occupancy grids for solver/hint lookups.
- **Async level generation:** boards sized 22×22 or larger use a lazily constructed Web Worker; smaller boards keep the synchronous path. A subtle skeleton/spinner appears after 80ms, with Back to menu/Escape cancellation and stale-request protection. If Worker is unavailable, deterministic main-thread generation remains as a fallback.
- **Power-ups:** Hint, Eraser, Magic Wand and Guide. The Eraser charge is deducted only when an arrow is actually erased. Hints and Wand use the same cage-aware rules as the live board. A free gift gives +2 Hint, +1 Eraser and +1 Wand every six hours; every fifth campaign level clear also grants +1 Hint.
- **Progress & scoring:** unlocked levels, stars, sound, power-ups, last played level, endless best and per-level best scores persist in `localStorage` with save validation/migration. The menu has five tier tabs, a five-column level grid and a total-star header. Consecutive correct arrows build a combo multiplier up to ×5; blocked arrows reset it. Every fifth campaign level clear awards a Hint, including replays.
- **Game state:** run-scoped timers prevent old Wand/win/error callbacks from affecting a restarted level. The board locks immediately at zero hearts, and a pause dialog is available from the back button.
- **Sound, feedback & accessibility:** synthesized Web Audio effects with combo-pitched whooshes, optional device haptics, keyboard-focusable arrows with hover/press/focus feedback, a subtle wrong-click board nudge, readable exit-path halos, deterministic sparkle pops on exit/erase, animated rescue-cage opening, dialog labels, live toast announcements, reduced-motion support and a viewport that does not disable browser zoom.
- **Onboarding & settings:** the first Level 1 move has a pulsing free-arrow coach mark. Desktop shortcuts cover Hint (`H`), Eraser (`E`), Wand (`W`), Guide (`G`), Restart (`R`), zoom (`+`/`-`), Fit (`0`) and Escape. The pause dialog includes sound, haptics, colorblind-friendly high-contrast, relaxed/practice mode and progress reset. Mobile buttons and SVG arrow hit areas use at least 44px targets.
- **Production readiness:** a friendly Error Boundary provides a Reload screen instead of a blank app. The production build includes an installable PWA manifest, app icons and a Workbox service worker with precached assets and offline navigation fallback; development preview does not register the service worker. Save schema v3 migrates legacy data and preserves fields from newer saves. GitHub Actions runs dependency install, all verification suites, the production build and PWA checks on pushes/PRs to `main`.
- **Interaction validation:** the jsdom suite covers level start, free-arrow play, coach dismissal, zoom/Fit, keyboard shortcuts, settings and relaxed-mode heart preservation. Worker tests cover deterministic generation, lazy creation/reuse, cancellation and no-Worker fallback; PWA checks cover the emitted offline worker chunk. Real-browser gameplay, gesture, worker loading, install/offline and 60fps checks remain separate manual validation because a browser binary is not available in the sandbox.

## Files
- `src/App.jsx` — thin screen orchestration (menu, generation loader, or game screen)
- `src/hooks/useGame.js` — game state, level lifecycle, persistence, and gameplay actions
- `src/hooks/` — run-scoped timers, board measurement/pan/zoom gestures, and keyboard shortcuts
- `src/components/GameScreen.jsx` — board, HUD, power-ups, and game modal composition
- `src/game/generator.js` — masks, ray-casting, solver, and validated deterministic generation
- `src/game/levelConfigs.js` — compact 100-row campaign configuration table; no eager mask construction at import
- `src/game/levelGenerator.worker.js`, `src/game/levelGeneratorClient.js` — lazy large-board generation, request cancellation and fallback
- `src/components/GenerationLoader.jsx` — delayed loading skeleton/spinner and cancel navigation
- `src/game/audio.js` — Web Audio synth engine
- `src/game/economy.js` — gift cooldown/rewards and combo multiplier rules
- `src/game/save.js` — save defaults, schema-v3 migration, validation, and persistence
- `src/game/constants.js`, `src/game/haptics.js` — shared constants and optional device feedback
- `src/components/` — icons, arrows/sparkles/coach mark, animals, board primitives, confetti, level selector, settings, error boundary, power-up and zoom/Fit controls
- `public/` and `vite.config.js` — PWA icons, manifest configuration and Workbox offline support
- `.github/workflows/ci.yml` — push/PR verification for `main`
- `src/index.css` — Tailwind and animations
- `scripts/verify-levels.mjs` — campaign/endless generation, solvability, self-block/cage/overlap rules, deterministic samples, and per-tier worst-case timing verification
- `scripts/verify-worker.mjs`, `scripts/verify-worker-client.mjs` — worker determinism, lazy reuse, cancellation and fallback verification
- `scripts/verify-economy.mjs` — gift, combo and milestone-hint rule verification
- `scripts/verify-save.mjs` — save preferences, validation, migration, and persistence verification
- `scripts/verify-ssr.mjs` — SSR smoke checks for the error boundary, menu/tier selector, HUD, settings/modals, arrow sparkles/coach mark, rescue cage, and zoom/Fit controls
- `scripts/verify-interactions.mjs` — jsdom interaction checks for gameplay, zoom/Fit, keyboard shortcuts, settings and relaxed mode
- `scripts/verify-pwa.mjs` — production manifest, icon, service-worker, registration and CI verification (`npm run test:pwa`)

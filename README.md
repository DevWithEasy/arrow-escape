# Arrow Escape — Puzzle Escape

A mobile-first puzzle game built with React, Tailwind CSS and SVG.

## Run it
```bash
npm install
npm run dev      # dev server (live preview)
npm test         # 24 verification scripts: levels, worker, economy, save, i18n, privacy,
                 # cloud, legal pages, lint, a11y, performance, design, contrast, audio,
                 # SSR, DOM interactions and the release-candidate regression
npm run test:pwa # production build + manifest/service-worker verification
npm run test:e2e # Playwright, mobile + desktop Chromium (needs `npx playwright install chromium`)
npm run build    # production build into dist/ (regenerates the legal pages first)
```

**Live:** <https://devwitheasy.github.io/arrow-escape/> — version `1.0.0` (see
`CHANGELOG.md`). The game is served from the `/arrow-escape/` subpath, so every
asset reference is base-relative; `npm run test:deploy` verifies that against a
real production build.

## How it works
- **Board & arrows:** a 2D grid of non-overlapping, multi-segment bent arrows rendered as smooth rounded SVG paths with triangular heads pointing UP/DOWN/LEFT/RIGHT.
- **Ray-casting:** tapping an arrow casts a ray from its head to the grid edge. Clear → green glow, whoosh, slide-out animation. Blocked → red flash, shake, collision marker, −1 of 3 hearts. The rescue cage is a solid blocker; inactive cells outside a shaped mask are open exit space.
- **Validated generator:** reverse-order placement, topological peel verification, geometry/overlap checks and deterministic seeds. A playable fallback is used if the regular generator cannot produce a valid board.
- **100 campaign levels + Endless:** the campaign opens with ten dense Starter boards (10–15 arrows, ramping steadily) and grows to 100 deterministic generated levels. A separate ten-lesson handcrafted tutorial is always available from the menu's "Replay tutorial" action; its objectives, coach dismissal and completion state are persisted without affecting campaign unlocks or records. Boards grow to a mobile-friendly maximum of 24×24, with a normalized difficulty curve and replayable seeds.
- **Zoom & pan:** mouse-wheel, pinch, drag-to-pan, zoom buttons and fit-to-screen. A compact zoom-percentage/Fit indicator appears whenever the board is zoomed in, including on mobile. Drag detection uses total displacement so slow drags do not become accidental taps.
- **Rendering performance:** arrow geometry is cached, SVG board sections are memoized, and drag/pinch transforms update through a composited `translate3d` layer before one commit at gesture end. Expensive transparent hit paths are painted only outside gestures, the dot grid is one cached SVG path, pinch-only layout reads are avoided during single-pointer drags, and wheel updates commit at most once per animation frame. The generator reuses placed-arrow ray keys and per-placement candidate context, and uses typed occupancy grids for solver/hint lookups. Worker-generated boards also re-observe their container after the loader unmounts, so they fit correctly on first render.
- **Async level generation:** boards sized 22×22 or larger use a lazily constructed Web Worker; smaller boards keep the synchronous path. A subtle skeleton/spinner appears after 80ms, with Back to menu/Escape cancellation and stale-request protection. Cancelling active generation terminates the old Worker so rapid restarts do not leave queued computation behind; a fresh request creates a replacement Worker. If Worker is unavailable, deterministic main-thread generation remains as a fallback.
- **Design system:** one token file (`src/styles/tokens.css`) drives colour, type, spacing, radius, shadow and motion; `tailwind.config.js` maps tokens to utilities and every component is token-only. Six chapter themes (First Escape, Meadow, River, Canyon, Summit, Legend) re-skin the board, dot grid, progress bar and menu mark without touching generation logic. See `DESIGN_SYSTEM.md`.
- **Audio:** 12 procedural SFX and six generative chapter music profiles (54-70 BPM), all synthesised at runtime - the game ships **zero** media assets, so there is no licensing chain and no offline fetch to fail. Music and SFX have independent volume sliders on separate gain buses, the context unlocks on the first gesture (iOS Safari), and muting stops the scheduler. See `AUDIO_LICENSE.md`.
- **Accessibility:** WAI-ARIA tabs with roving tabindex and arrow-key navigation, polite + assertive live regions for screen readers, colour-independent feedback (hint ring + `H` badge, collision `X`, combo text), 44px touch targets, rem-based type that scales with OS font settings, and reduced-motion alternatives that keep perceivable feedback static instead of merely shorter. See `ACCESSIBILITY.md`.
- **Performance budgets:** enforced by `npm run test:perf` — worst level generation ~58 ms (budget 200), worst board ~275 static SVG nodes (budget 400), full campaign ~1.36 s (budget 3.0 s), heap growth ~17.5 MB (budget 64 MB), 9 viewport fit checks and 1170 scripted taps with per-tap invariant assertions. See `PERFORMANCE_BUDGET.md`.
- **Power-ups:** Hint, Eraser, Magic Wand and Guide. The Eraser charge is deducted only when an arrow is actually erased. Hints and Wand use the same cage-aware rules as the live board. A free gift gives +2 Hint, +1 Eraser and +1 Wand every six hours; every fifth campaign level clear also grants +1 Hint.
- **Progress & scoring:** unlocked levels, stars, sound, power-ups, last played level, endless best and per-level best scores persist in `localStorage` with save validation/migration. The menu has five tier tabs, a five-column level grid and a total-star header. Consecutive correct arrows build a combo multiplier up to ×5; blocked arrows reset it. Every fifth normal campaign level clear awards a Hint, including replays. Relaxed clears unlock campaign levels and award at most one star, but do not record best scores, Endless records or milestone rewards.
- **Daily Challenge:** one board per local calendar day, identical on every device and reproducible offline. The seed is an FNV-1a hash of `YYYY-MM-DD`, the board size is 13-15 (up to 20 for narrow shapes such as the camel) with at least 15 interlocked arrows, and the mask shape follows the weekday so the daily has a rhythm. Only the first attempt of a day is recorded, so a streak cannot be farmed by replaying; a missed day resets it to 1 and a failed attempt resets it to 0. The day rolls over at the player's **local** midnight (documented consequence: changing timezone can change the board mid-day). See `src/game/daily.js`.
- **Achievements:** nine achievements over eight counters, stored in `save.achievements`. Counters are additive where replays must count (`clears`, `perfectClears`, `noPowerClears`) and maxima where only the best matters (`maxCombo`, `endlessBest`, `maxLevelCleared`, `dailyStreak`). A player upgrading from an older save is credited retroactively for clears their stars prove, their Endless best and their daily streak; counters that cannot be inferred start at zero rather than being invented. The trophy button opens a progress panel, and newly unlocked achievements are named on the result screen.
- **Replay motivation:** the result screen shows score, moves, hearts left, best score, whether this run set a new best, how many power-ups it cost and the explicit goal for next time. A Share button hands a **spoiler-free** summary to the Web Share API or the clipboard: level, chapter, stars, score, moves, hearts and date only — no grid, no arrow directions, no solution order, and no network request in any path. `scripts/verify-share.mjs` enforces the field list.
- **Localization:** English and Bengali (`বাংলা`) across every user-visible string, 162 keys with enforced parity in both directions. Numbers, dates and durations follow the locale (`bn-BD` gives Bengali digits and the lakh grouping convention), and the document `lang` attribute switches the CSS font stack, extra line-height for conjuncts and word wrapping. The language picker lives in Settings and only touches `save.locale` — verified to leave stars, unlocks, best scores, power-ups, daily progress and achievements byte-identical.
- **Privacy & consent:** three independent opt-in purposes (`analytics`, `crash`, `cloud`) live in Settings → Privacy and **all start off**. A fresh save grants nothing, only a literal `true` counts as permission, and revoking drops the matching queue in the same tick. Consent is stored on the save, so it is local, portable and included in an export. See `PRIVACY.md`.
- **Privacy-friendly analytics:** 15 allowlisted events whose props are only non-negative integers, small enums (`levels`/`endless`/`daily`, `hint`/`eraser`/`wand`/`guide`, `en`/`bn`) or coarse buckets (`0-19`…`100+`, `<30s`…`10m+`). Unknown events and props are dropped at the boundary, the queue is capped at 200, and the module contains no `fetch` and no endpoint — the transport is injected by the host and is `null` in the shipped build.
- **Privacy-safe crash reporting:** the Error Boundary reports through a module that attaches nothing from the save, scrubs URLs/emails/long digit runs/tokens/hex from messages, keeps only function names from the stack (no paths or line numbers), allowlists its context keys, and caps the queue at 25. Reporting is wrapped so it can never mask the original error.
- **Optional cloud save:** provider-agnostic and entirely no-op without a configured backend. Conflicts resolve by **monotonic merge** — every progress field takes the value representing the most progress, per-key maps union, power-up stock is never removed, preferences stay device-local and consent is the intersection — so a clock skew or a restored old phone cannot delete a cleared level. Remote payloads are validated (shape, version ceiling, 256 KiB) before use. Settings offers a portable JSON export and a cloud-data delete that leaves local progress alone.
- **Game state:** run-scoped timers prevent old Wand/win/error callbacks from affecting a restarted level. The board locks immediately at zero hearts. Hiding the tab auto-pauses active play and suspends audio; existing modals are preserved. One-step direct-tap Undo restores the arrow, hearts, score, moves, combo, Eraser charge and pending win/hearts timers once per level.
- **Sound, feedback & accessibility:** synthesized Web Audio effects with combo-pitched whooshes, optional device haptics, keyboard-focusable arrows with hover/press/focus feedback, a subtle wrong-click board nudge, readable exit-path halos, deterministic sparkle pops on exit/erase, animated rescue-cage opening, dialog labels, live toast announcements, reduced-motion support and a viewport that does not disable browser zoom.
- **Onboarding & settings:** the optional Replay tutorial uses a pulsing free-arrow coach mark and step-by-step lessons; campaign Level 1 starts directly as a 10–15 arrow puzzle. Desktop shortcuts cover Hint (`H`), Eraser (`E`), Wand (`W`), Guide (`G`), Undo (`U`), Restart (`R`), zoom (`+`/`-`), Fit (`0`) and Escape. The in-game pause sheet stays focused on Resume, Restart Level and Menu; sound, haptics, high-contrast, relaxed/practice, language, privacy and progress-reset settings live in the menu's Settings dialog. Modals trap focus, restore the triggering control and block background shortcuts. Mobile buttons and SVG arrow hit areas use at least 44px targets.
- **Production readiness:** a friendly Error Boundary provides a Reload screen instead of a blank app, and a collapsed "Technical details" section that shows the error message and component stack in the player's own language - so a crash can be reported without opening DevTools. The production build includes an installable PWA manifest, app icons and a Workbox service worker with precached assets and offline navigation fallback; development preview does not register the service worker. The worker uses `autoUpdate` + `cleanupOutdatedCaches`, so a returning player picks up a new build on the next navigation without accumulating stale caches. Save schema v7 adds the consent block on top of v6's daily, achievement and locale fields and v5's tutorial progress and independent music/SFX volumes; it migrates legacy data (a pre-v7 save gains every consent purpose withheld) and preserves fields from newer saves. GitHub Actions runs dependency install, all verification suites, the production build and PWA checks on pushes/PRs to `main`.
- **Browser automation:** a Playwright suite (`e2e/`, `npm run test:e2e`) runs against the production build in CI across mobile and desktop Chromium. It covers menu → campaign Level 1 and Replay tutorial, free-arrow play, power-ups, worker-generated Level 100 fitting the viewport, drag/zoom/tap, pause/resume, save/reload persistence, offline boot and play, the precache contents, real measured touch targets, reduced motion, font scaling, and screenshot artefacts for human review. Real-device behaviour is tracked in `DEVICE_REGRESSION.md`.
- **Release engineering:** `CHANGELOG.md` (Keep a Changelog + SemVer) and `RELEASING.md` define the version policy, the pre-release checklist, the service-worker update procedure and the rollback procedure. `scripts/verify-release.mjs` walks the player journeys end to end and gates the release on version/changelog consistency, every P0 roadmap task, the required legal and support documents, and the absence of any network dependency in the shipped modules.
- **Interaction validation:** the jsdom suite covers menu settings and focus restoration, auto-pause, successful and blocked-move Undo, level start, free-arrow play, coach dismissal, zoom/Fit, modal focus trapping and wrap (from the dialog's real last focusable element), keyboard shortcuts, relaxed-mode heart preservation, Daily Challenge determinism across a reload, the achievements panel, switching language mid-game without disturbing saved state, and the consent controls. Worker tests cover deterministic generation, lazy creation/reuse, active cancellation/termination and no-Worker fallback; PWA checks cover the emitted offline worker chunk. Headless Chromium checks cover worker loading, initial board fitting, drag frame timing, tapping after gestures and the Phase 1 menu/undo/pause/focus flows. Physical-device gestures, install/offline behavior and sustained mobile frame rates remain manual validation.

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
- `src/game/progression.js` — normal/relaxed completion records, campaign unlocks, stars and best-score preservation
- `src/game/save.js` — save defaults, schema-v6 daily/achievement/locale migration, validation, and persistence
- `src/game/i18n.js` — English and Bengali message tables, `t()` interpolation, locale-aware number/date/duration formatting
- `src/game/daily.js` — date-seeded daily board, streak rules and first-attempt-only recording
- `src/game/achievements.js` — achievement catalogue, counter folding and retroactive derivation
- `src/game/shareCard.js` — spoiler-free share text, standalone SVG card and share fallbacks
- `src/game/consent.js` — the three consent purposes, the machine-checkable data inventory and the grant/revoke rules
- `src/game/analytics.js` — allowlisted event schema, coarse buckets, capped queue and injected transport
- `src/game/crash.js` — message redaction, stack summarising, context allowlisting and the crash queue
- `src/game/cloud.js` — monotonic save merging, conflict resolution, remote validation, export/import and the injected backend
- `src/game/chapters.js` — campaign chapter metadata and theme resolution (presentation only)
- `src/styles/tokens.css` — design tokens and the high-contrast variant
- `src/game/tutorialLevels.js` — ten optional handcrafted tutorial lessons, objectives, coaching, and power-up lesson flags
- `src/game/constants.js`, `src/game/haptics.js` — shared constants and optional device feedback
- `src/components/` — icons, arrows/sparkles/coach mark, animals, board primitives, confetti, level selector, settings, focus-managed modals, error boundary, power-up and zoom/Fit controls
- `public/` and `vite.config.js` — PWA icons, manifest configuration and Workbox offline support
- `.github/workflows/ci.yml` — push/PR verification for `main`
- `src/index.css` — Tailwind and animations
- `scripts/verify-levels.mjs` — campaign/endless generation, solvability, self-block/cage/overlap rules, deterministic samples, and per-tier worst-case timing verification
- `scripts/verify-tutorial.mjs` — ten tutorial lessons, eraser-aware rescue validation, and tutorial + volume save migration verification
- `scripts/verify-design.mjs` — design-token integrity, token-only component guard, chapter coverage and reduced-motion coverage
- `scripts/verify-contrast.mjs` — WCAG AA contrast audit for both themes and every chapter accent
- `scripts/verify-audio.mjs` — audio graph routing, volume clamping, mute, gesture unlock and music scheduler
- `scripts/verify-a11y.mjs` — ARIA tabs wiring, live-region announcements, colour-independent feedback, touch targets and the keyboard-only play path
- `scripts/verify-performance.mjs` — generation time, SVG node count, heap growth, viewport fit maths and rapid-tap stress invariants
- `e2e/` — Playwright specs run against the production build in CI
- `scripts/verify-worker.mjs`, `scripts/verify-worker-client.mjs` — worker determinism, lazy reuse, cancellation and fallback verification
- `scripts/verify-economy.mjs` — gift, combo and milestone-hint rule verification
- `scripts/verify-progression.mjs` — normal/relaxed campaign and Endless progression, record preservation and save immutability verification
- `scripts/verify-save.mjs` — save preferences, validation, migration, and persistence verification
- `scripts/verify-daily.mjs` — daily determinism, local-date/timezone rule, streak and first-attempt rules, offline generation and stale-save handling
- `scripts/verify-achievements.mjs` — achievement catalogue, counter honesty (additive vs maxima), retroactive seeding and save-v6 migration
- `scripts/verify-share.mjs` — spoiler-free share summary/text/SVG, no network in any path, and share/clipboard/failure fallbacks
- `scripts/verify-i18n.mjs` — key parity, no hard-coded copy in any component, locale-aware formatting, Bengali font/wrapping rules and language/state isolation
- `scripts/verify-privacy.mjs` — consent defaults, allowlisted analytics schema, injection rejection, queue caps, transport gating, crash redaction and policy/code agreement with `PRIVACY.md`
- `scripts/verify-cloud.mjs` — monotonic merging, conflict resolution, remote validation, export/import round trips and consent-gated cloud sync
- `PRIVACY.md`, `TERMS.md`, `THIRD_PARTY.md`, `SUPPORT.md`, `STORE_LISTING.md`, `RELEASING.md`, `CHANGELOG.md` — the launch documents; the Markdown is authoritative and the HTML pages are generated from it
- `scripts/verify-ssr.mjs` — SSR smoke checks for the error boundary, menu/tier selector, HUD, settings/modals, arrow sparkles/coach mark, rescue cage, and zoom/Fit controls
- `scripts/verify-interactions.mjs` — jsdom checks for menu settings/focus, auto-pause, successful and blocked-move Undo, zoom/Fit, modal focus trapping and wrap, keyboard shortcuts, relaxed mode, daily determinism, the achievements panel, language switching and the consent controls
- `scripts/verify-legal-pages.mjs` — generated `privacy.html`/`terms.html` are fresh, complete, offline-safe and reachable from Settings
- `scripts/verify-lint.mjs` — syntax, no debug residue, no hard-coded endpoint, file hygiene, import graph and test hygiene (`npm run test:lint`)
- `scripts/verify-deployment.mjs` — a real `VITE_BASE=/arrow-escape/` build: base path, manifest icons, worker URL, precache and offline fallback (`npm run test:deploy`)
- `scripts/verify-release.mjs` — release-candidate regression: full campaign, Endless, tutorial, daily, save migrations, install scenarios, cloud conflicts and the release gate (`npm run test:release`)
- `scripts/build-legal-pages.mjs` — renders `PRIVACY.md`/`TERMS.md` into the offline-readable pages (`npm run build:legal`)
- `scripts/verify-bundle.mjs` — executes the built bundle in jsdom and asserts the menu renders, that React appears exactly once, and that the crash screen is not showing (`npm run test:bundle`)
- `scripts/verify-pwa.mjs` — production manifest, icon, service-worker, registration and CI verification (`npm run test:pwa`)

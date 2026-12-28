# Arrow Escape — Step-by-Step Improvement Plan

> Prepared as a phased engineering & game-design roadmap based on the current codebase (`src/App.jsx`, `src/game/generator.js`, `src/game/audio.js`, `src/index.css`, `index.html`).

---

## Executive Assessment

**What is already strong:**
- Solid, solvability-guaranteed reverse-order DAG generator with topological peel verification.
- Zero external asset dependencies (procedural SVG graphics + Web Audio API synth).
- Working mobile-first viewport with pinch/wheel zoom, pan, and drag-vs-tap disambiguation.
- Clean core loop: clear visual feedback (flash, shake, collision `✕`, confetti, floating score).

**Top risks holding the game back:**
1. **Race conditions from uncancelled timers** — fast restarts/wand usage can mutate a brand-new level.
2. **Broken economy promise** — toast directs players to a free gift in the menu that does not exist yet.
3. **60fps drop & main-thread stalls** — pan/zoom re-renders the entire 722-line tree and all SVG geometry; high-level generation runs synchronously with heavy `Set` allocations.
4. **Monolithic architecture** — `src/App.jsx` (722 lines) mixes rendering, physics/ray-casting orchestration, persistence, SVG math, and modals with zero automated tests.

---

## Phase 1: Stability & Critical Bug Fixes (Priority: P0)

Fix correctness and state-safety bugs before adding new features.

### 1.1 Centralized Timer Management
- **Problem:** `setTimeout` calls in `removeArrowById`, `onArrowClick`, `useWand`, and `useHint` (`src/App.jsx`) are never cancelled on level restart, next level, or returning to menu.
- **Fix:** Track active timer IDs in a `timersRef = useRef(new Set())` (or a small `useTimers()` hook) with `schedule(fn, ms)` and `clearAll()`.
- **Call `clearAll()` inside:** `startWithCfg`, menu transition, and component unmount.
- **Result:** Zero ghost win modals, ghost heart-loss modals, or Wand deleting arrows in the next level.

### 1.2 Atomic Eraser Deduction
- **Problem:** `toggleEraser()` decrements `powerups.eraser` when turned **on**. If the player restarts or goes to the menu before tapping an arrow, the eraser is permanently lost.
- **Fix:** Only decrement `powerups.eraser` inside `onArrowClick()` at the exact moment an arrow is erased.
- **Result:** Toggling Eraser on/off or restarting never loses a charge.

### 1.3 Fix Rescue Cage Ray-Casting
- **Problem:** `getMask('rescue', size)` removes cage cells from `active` so arrows cannot *spawn* inside the cage, but `checkRay()` in `src/game/generator.js` only checks `occupied` arrows — arrows pointing across the cage escape straight through the animal.
- **Fix:** Decide the intended rule explicitly and enforce it consistently:
  - *Option A (Recommended — tighter puzzle):* Treat cage cells as solid blockers in `checkRay()` and `genCandidate()` so arrows must never shoot through the animal.
  - *Option B (Visual clarity):* Keep cage passable but add a clear "bridge/under-pass" style during exit.

### 1.4 Remove Dead Economy Promise / Add Free Refill
- **Problem:** Out-of-power-up toasts tell players `"Get free ones in the menu 🎁"` and `ICONS.gift` exists, but no claim UI exists.
- **Fix:** Add a working **Free Gift / Refill** button in the menu (with cooldown saved in `localStorage`, e.g., +2 Hint, +1 Eraser, +1 Wand every few hours or when all are at 0).

### 1.5 Fix Minor Logic & Cleanup Bugs
- Fix stale `modal` check in `handleWin()` (use a ref or guard solely on `winScheduledRef.current` + `arrowsRef.current.length === 0`).
- Remove redundant `localStorage.setItem(SAVE_KEY, ...)` in the Menu Reset handler (already synced by `useEffect`).
- Remove unused code: `ICONS.x`, `ICONS.home`, `audio.pop()`, `.animate-wiggle`.
- Sync `README.md` with reality (100 levels, current grid sizing, updated file structure).

**Done when:** You can spam Wand + Restart rapidly, toggle Eraser + Menu, play Rescue levels, and run out of power-ups with zero broken states.

---

## Phase 2: Performance & Frame-Rate Engineering (Priority: P0)

Keep pan/zoom locked at 60fps on mid-range mobile devices and eliminate level-load stalls.

### 2.1 Eliminate Pan/Zoom Re-render Storms
- **Problem:** Every `pointermove` pixel triggers `setView`, which re-renders all HUD, dot-grid `<circle>`s, and calls `arrowGeometry(arrow)` + `smoothPath()` for every arrow.
- **Fix:**
  1. Precompute geometry (`d`, `headPoints`, `head`) once per level when `arrows` are generated (or `useMemo` keyed by arrow ID/cells).
  2. Wrap `ArrowShape`, `DotGrid`, `SightLines`, and `RescueCage` in `React.memo`.
  3. Apply pan/zoom `transform` via a ref (`boardTransformRef.current.style.transform = ...`) during active drag/pinch, and commit state only on `pointerup` / zoom button click.
- **Result:** Butter-smooth 60fps pan/pinch even on Level 80–100 boards (150+ arrows).

### 2.2 Optimize `src/game/generator.js`
- **Problem:** Inside `genCandidate()`, every candidate trial allocates `new Set(rayCells(...))` for every previously placed arrow. `solvePeel()` also rebuilds `new Set(arrow.cells)` repeatedly.
- **Fix:**
  1. Cache each placed arrow's ray key list (`rayKeys`) once on placement instead of recomputing per candidate.
  2. Replace nested `Set` lookups inside tight loops with flat `Uint8Array` / `Int32Array` occupancy grids (`size * size`).
  3. Reuse `checkRay` with `occupied` map directly without recreating `own` sets (compare `occ === arrow.id`).
- **Expected gain:** 5–10× faster generation on large levels (size 30–55).

### 2.3 Offload Generation & Lazy-Load `LEVELS`
- **Problem:** `LEVELS` runs `getMask()` 100 times synchronously at module import, and `generateLevel()` blocks the main thread when starting high levels.
- **Fix:**
  - Move `generateLevel()` into a lightweight Web Worker for large boards (`size >= 22`) with a subtle loading skeleton/spinner if >80ms.
  - Cache/precompute `LEVELS` dimensions lazily or store a compact table.

**Done when:** Level 100 generates in <200ms without freezing the UI, and dragging a dense board stays smooth at 60fps.

---

## Phase 3: Architecture & Automated Testing (Priority: P1)

Break the monolith into clean, maintainable modules and lock down generator correctness.

### 3.1 Proposed Folder Structure
```text
src/
  game/
    generator.js      # Pure generation, masks, solver (zero DOM)
    audio.js          # Web Audio synth + mute/combo pitch support
    constants.js      # CELL, ESCAPE_MS, SAVE_KEY, palette
  hooks/
    useSave.js        # localStorage persistence + schema migrations
    useTimers.js      # Safe cancellable timeouts
    useViewport.js    # Fit-to-screen, wheel zoom, pointer pan/pinch
  components/
    Icons.jsx         # Icon + HeartIcon
    MenuScreen.jsx    # Title, modes, level grid, gift button
    GameHud.jsx       # Header, hearts, score, progress bar
    GameBoard.jsx     # Memoized SVG board, dot grid, guides
    ArrowShape.jsx    # Memoized ArrowShape + ExitingArrow
    Animals.jsx       # Sheep + Penguin rescue sprites
    Modals.jsx        # Out of Hearts, Level Complete, Settings
    Confetti.jsx      # Victory particle overlay
    PowerButton.jsx   # Toolbar button
  App.jsx             # Thin screen orchestrator (<150 lines)
```

### 3.2 Add Automated Generator Tests
- Add a fast Node test script (`scripts/verify-levels.mjs` or Vitest):
  - Verify all **100 `LEVELS`** are 100% solvable (`solvePeel`).
  - Verify zero overlapping arrow cells.
  - Verify no arrow blocks itself (`self: true`).
  - Verify Rescue levels have zero arrows inside the cage (and zero rays crossing it if Option A is chosen).
  - Print worst-case generation time per tier (`Challenger` → `Legend`).

**Done when:** `npm run test:levels` passes 100/100 levels with timing benchmarks, and `App.jsx` is under 150 lines.

---

## Phase 4: Game Feel, "Juice" & Visual Polish (Priority: P1)

Turn a good puzzle prototype into a tactile, addictive game.

### 4.1 Combo System & Audio Escalation
- Track consecutive correct taps (`combo`).
- Multiply score (`+100 * comboMultiplier`) and show a snappy `x3!`, `x5!` badge.
- Escalate `whoosh` / chime pitch slightly with each combo step using `audio.js`.
- Reset combo on a wrong click.

### 4.2 Tactile Feedback
- **Haptics:** `navigator.vibrate?.(18)` on clear, `navigator.vibrate?.([30, 40, 30])` on blocked tap (mobile).
- **Micro board shake:** Subtle 1–2px container nudge on wrong click for impact.
- **Arrow hover/press state:** On desktop, highlight the hovered arrow slightly so tap targeting feels crisp.
- **Trail / Sparkle:** Subtle glowing trail or tiny particle pop when an arrow exits or gets erased.
- **Animal Rescue payoff:** Animate the cage bars sliding up/fading open smoothly when the final arrow clears.

### 4.3 Visual Polish
- Respect `prefers-reduced-motion` media query in `src/index.css`.
- Add a crisp subtle drop-shadow or thin white halo under overlapping exit paths so exiting arrows read cleanly over stationary ones.
- Show an indicator on the board when zoomed in far (e.g., compact "Fit" button visible on mobile too, not just `hidden sm:flex`).

---

## Phase 5: UX, Progression & Retention (Priority: P2)

Make the game rewarding to come back to and effortless on both mobile and desktop.

### 5.1 Mobile-Friendly Level Selector
- **Problem:** `grid-cols-10` on `max-w-md` creates tiny, hard-to-tap squares.
- **Fix:** Switch to `grid-cols-5` (or `grid-cols-6`) grouped by tier tabs (`1–20`, `21–40`, `41–60`, `61–80`, `81–100`) with a **total stars** header (`42 / 300 ★`).

### 5.2 Meaningful Power-Up Economy
- Award **+1 Hint** on every 5th level cleared (or first 3-star clear of a tier).
- Keep the **Free Refill / Gift** button in the menu with a clear cooldown timer.
- Allow **optional "Relaxed / Practice Mode"** toggle (no heart loss) for players who enjoy zero-stress untangling.

### 5.3 Onboarding & Controls
- **Level 1 Interactive Coach Mark:** Soft pulsing ring around a guaranteed-free arrow on the player's very first move ("Tap a free arrow to slide it out").
- **Desktop Keyboard Shortcuts:**
  - `H` — Use Hint
  - `E` — Toggle Eraser
  - `W` — Use Wand
  - `G` — Toggle Guide/Ruler
  - `R` — Restart level
  - `+` / `-` / `0` — Zoom in / out / Fit
  - `Esc` — Cancel Eraser or return to Menu
- **Pause / Settings modal** with sound toggle, haptics toggle, colorblind-friendly high-contrast palette option, and progress reset.

### 5.4 Accessibility
- Add descriptive `aria-label` attributes to interactive SVG arrows (e.g., `"Arrow pointing up"`).
- Ensure minimum 44×44px tap targets on mobile buttons.

---

## Phase 6: Production Readiness & Shipping (Priority: P2)

- **Error Boundary:** Wrap `<App />` in a friendly React Error Boundary so unexpected runtime issues show a clean "Reload" screen instead of a blank page.
- **PWA / Offline Support:** Add `manifest.json`, app icons, and a basic service worker (`vite-plugin-pwa`) so players can install it on their home screen and play offline.
- **Save Versioning:** Add a `version` field and migration helper in `useSave.js` so future updates never wipe player progress.
- **GitHub Actions CI:** Run `npm ci`, `npm run build`, and `node scripts/verify-levels.mjs` automatically on every push/PR to `main`.

---

## Recommended Execution Order

| Step | Phase | Focus | Effort | Impact |
| :--- | :--- | :--- | :--- | :--- |
| 1 | Phase 1 | Timer cleanup, atomic eraser, rescue ray rule, free gift | Small (1–2 hrs) | Critical |
| 2 | Phase 2.1 | Memoized SVG + ref-driven pan/zoom transform | Small–Med (2 hrs) | Very High |
| 3 | Phase 2.2 | Optimize `generator.js` with typed arrays + cached rays | Medium (2–3 hrs) | High |
| 4 | Phase 3 | Split `App.jsx` + add 100-level verification test script | Medium (3–4 hrs) | High |
| 5 | Phase 4 | Combo system, haptics, pitch escalation, exit polish | Medium (2–3 hrs) | High |
| 6 | Phase 5 | `grid-cols-5` tier selector, rewards, Level 1 coach mark, hotkeys | Medium (3–4 hrs) | High |
| 7 | Phase 6 | Error Boundary, PWA/offline, GitHub Actions CI | Small–Med (2 hrs) | Medium |

> **Pro Tip:** Commit and verify after each step (`npm run build` + level test). Never mix a big architecture refactor (Phase 3) with gameplay changes (Phase 4) in the same commit.

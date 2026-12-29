# Changelog

All notable changes to Arrow Escape are recorded here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and
the project uses [Semantic Versioning](https://semver.org/). See
`RELEASING.md` for the release policy and the procedure.

## [Unreleased]

### Fixed

- Daily and Endless no longer fall back to scattered one-cell arrows on shaped
  or crowded boards. Narrow Daily shapes use a slightly larger board so every
  day has at least 15 interlocked arrows. Some Daily and Endless boards differ from 1.0.0; the 100
  campaign boards are unchanged.
- Losing a Daily Challenge is now recorded and resets the streak. A Revive
  continues the same attempt.
- A clear that needed a Revive is worth one star instead of two.
- Toasts, screen-reader announcements, tutorial coaching, level labels and the
  gift countdown now follow the selected language, and resetting progress keeps it.
- The verification suite runs on Windows checkouts (LF line endings, file paths).

## [1.0.0] — 2026-12-28

First public release candidate.

### Added

- **Campaign**: 100 levels across six chapters (First Escape, Meadow, River,
  Canyon, Summit, Legend), opening with ten handcrafted tutorial lessons.
  Boards grow to a mobile-friendly 24×24 with a normalised difficulty curve.
- **Daily Challenge**: one deterministic board per local calendar day,
  reproducible offline, with streaks and first-attempt-only scoring.
- **Endless mode** with per-round scaling.
- **Achievements**: nine achievements over eight counters, credited
  retroactively to progress already earned.
- **Result sharing**: spoiler-free share text and a standalone SVG card, handed
  to the Web Share API or the clipboard with no network request.
- **Localization**: English and Bengali (`বাংলা`) across every user-visible
  string, with locale-aware number, date and duration formatting.
- **Privacy controls**: three independent opt-in purposes (analytics, crash
  reports, cloud backup) in Settings → Privacy, all off by default.
- **Optional cloud save**: monotonic conflict resolution, remote validation,
  portable JSON export/import, and cloud-data deletion.
- **Privacy-friendly analytics**: 15 allowlisted events whose props are only
  integers, small enums or coarse buckets.
- **Privacy-safe crash reporting**: redacted messages, function-name-only
  stacks, allowlisted context.
- **Legal and support pages**: `PRIVACY.md`, `TERMS.md`, `THIRD_PARTY.md`,
  `SUPPORT.md`, rendered into offline-readable `privacy.html` and `terms.html`.
- **Store assets**: social preview image, store banner, and a store listing
  with tested-only platform claims.

### Accessibility

- WAI-ARIA tabs with roving tabindex and arrow-key navigation.
- Polite and assertive live regions for screen readers.
- Colour-independent feedback: hint ring plus `H` badge, collision `X`, combo
  text.
- 44px minimum touch targets across 17 components.
- Full keyboard-only play path (`H`, `E`, `W`, `G`, `U`, `R`, `+`/`-`, `0`,
  `Esc`).
- Reduced-motion alternatives that keep perceivable feedback static rather than
  merely shorter.
- Rem-based type that scales with OS font settings; browser zoom is never
  disabled.
- Bengali text wrapping, a Bengali font stack, and extra line-height for
  conjuncts.

### Performance

- Arrow geometry cached; SVG board sections memoized.
- Drag and pinch transforms update through a composited `translate3d` layer
  with one commit at gesture end.
- Expensive transparent hit paths are painted only outside gestures; the dot
  grid is a single cached SVG path.
- Boards of 22×22 or larger generate in a lazily constructed Web Worker, with
  cancellation and a synchronous fallback.
- Measured: worst level generation 55–60 ms (budget 200), worst board ~275
  static SVG nodes (budget 400), full campaign ~1.4 s (budget 3.0 s), heap
  growth ~10–17 MB (budget 64 MB).

### Fixed

- Tutorial lessons 3 and 10 were unsolvable as shipped; both now validate.
- Worker-generated boards re-observe their container after the loader unmounts,
  so they fit the viewport on first render.
- Cancelling generation now terminates the old Worker instead of leaving queued
  computation behind.
- Blocked taps no longer consume an Eraser charge.
- One-step Undo restores the arrow, hearts, score, moves, combo, Eraser charge
  and pending win/hearts timers.
- The legal pages used origin-root links, which 404 under the GitHub Pages
  subpath; they are now relative.
- The service worker precache no longer includes the 220 kB social preview
  image, which had more than doubled the offline payload.

### Security and privacy

- Save schema v7 adds the consent block; every migration path withholds all
  purposes.
- Corrupt or hostile saves are scrubbed rather than trusted: invalid unlock
  ids, non-numeric counters, malformed daily dates and oversized history are
  all dropped.
- Cloud sync validates remote payloads (shape, version ceiling, 256 KiB) before
  use, and conflicts resolve by monotonic merge so no progress is ever lost.
- No third-party tracker, no advertising SDK, no cookies, and no hard-coded
  endpoint anywhere in `src/`.

## Known issues

- Real-device verification is incomplete. `DEVICE_REGRESSION.md` has the matrix
  but no filled-in rows; platform claims in `STORE_LISTING.md` are deliberately
  limited to what CI verifies (Chromium, mobile and desktop viewports).
- The cloud backend and telemetry transports are host-injected and are `null`
  in the shipped build. Sync and telemetry are therefore inert until a
  deployment provides them.
- Playwright browsers are not installed in every development environment, so
  `npm run test:e2e` may need `npx playwright install chromium` first.

## Earlier history

Development before 1.0.0 is recorded in `PROFESSIONAL_RELEASE_PLAN.md`
(Phases 0–8) rather than in this file. The repository's first commit contains
the initial game, and each phase added a documented, tested increment.

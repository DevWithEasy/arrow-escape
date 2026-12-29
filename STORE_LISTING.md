# Store listing

Copy for every place the game is listed. Platform claims are deliberately
conservative — see §4 for exactly what has been tested.

## 1. Short description (≤ 80 characters)

> Untangle the maze, free every arrow. 100 levels, daily puzzle, plays offline.

## 2. Long description

**Arrow Escape** is a logic puzzle about untangling.

Every board is a knot of bent arrows packed into a grid. Tap one and it slides
out along its own path — but only if nothing is in the way. Blocked arrows cost
a heart. Rescue the animal in the cage, keep three hearts, and clear the board.

There is no timer and no fail state you cannot recover from. The puzzle is the
point.

**100 campaign levels**, opening straight into 10–15 arrow puzzles and ramping
through dense, full-screen boards across six chapters: First Escape, Meadow,
River, Canyon, Summit and Legend. A separate ten-lesson tutorial is always
available from the menu if you want a guided replay. Boards grow to a
mobile-friendly 26×26 with a normalised difficulty curve.

**A Daily Challenge** — one board per calendar day, identical for every player,
reproducible offline. Consecutive days build a streak; only the first attempt of
the day counts, so you cannot farm it by replaying.

**Endless mode** for players who want to see how far they can go.

**Nine achievements**, credited retroactively to progress you already made.

**English and বাংলা**, including Bengali digits in the score and date.

**Plays offline.** Install it and the whole game is on your device — no
connection, no account, no ads.

**Accessibility built in.** Keyboard-only play, screen-reader announcements,
colour-independent feedback, 44px touch targets, reduced-motion alternatives,
and a high-contrast palette.

### What makes it different

- **Validated generation.** Every board is verified solvable by a reverse-order
  peel before it is shown to you, and a playable fallback is used if generation
  cannot produce a valid board.
- **No media assets.** All sound is synthesised at runtime; all visuals are SVG
  and CSS. The whole game is a few hundred kilobytes.
- **Privacy by default.** No account, no ads, no tracking. Analytics, crash
  reports and cloud backup are all opt-in and all off by default.
- **Respects your hands.** One-step Undo restores the arrow, hearts, score,
  moves and combo. Drag-to-pan and pinch-to-zoom are separated from taps by
  displacement, so slow drags never become accidental moves.

## 3. Feature bullets (store field, ≤ 5)

1. 100 campaign levels plus a Daily Challenge and Endless mode
2. Fully offline — install and play with no connection
3. English and Bengali, with Bengali digits
4. Keyboard, screen reader and reduced-motion support
5. Free, no account, no ads, no tracking

## 4. Supported platforms — tested claims only

This section is deliberately narrow. Nothing here is claimed without having
been run.

### Verified in CI on every pull request

| Target | How | Status |
|---|---|---|
| Linux, Chromium, **mobile viewport** (412×915, Pixel 7 profile) | Playwright `mobile-chromium` project against the production build | ✅ verified |
| Linux, Chromium, **desktop viewport** (1280×800) | Playwright `desktop-chromium` project against the production build | ✅ verified |
| DOM behaviour (menu, play, undo, modals, focus, keyboard, consent) | jsdom suite, `scripts/verify-interactions.mjs` | ✅ verified |
| Viewport fit maths across 9 viewports | `scripts/verify-performance.mjs` | ✅ verified |
| Offline boot, precache contents, service worker | `scripts/verify-pwa.mjs` + `e2e/offline.spec.js` | ✅ verified |
| Save migration v1 → v7, corrupt-save scrubbing | `scripts/verify-save.mjs` | ✅ verified |

### Expected to work, **not yet verified on hardware**

These are in the device matrix (`DEVICE_REGRESSION.md`) but the matrix has not
been filled in for a release yet. Do not publish them as tested claims until
the corresponding row is ticked.

| Target | Why it is expected to work | Evidence gap |
|---|---|---|
| Android 10+ Chrome | Chromium engine, same as the verified mobile project | No real device run |
| iOS 15+ Safari | Standard PWA APIs; safe-area insets are handled in CSS | WebKit-specific audio unlock and install flow untested |
| iPadOS Safari | Responsive layout is viewport-driven | Tablet landscape untested |
| macOS Safari | WebKit engine | Untested |
| Windows Firefox | Standard web platform APIs | Second engine untested |

### Honest wording for store fields

> **Works on:** any modern web browser. Verified in Chromium on mobile and
> desktop viewports; installable as a Progressive Web App on Android and iOS.
> Real-device verification for other platforms is tracked in
> `DEVICE_REGRESSION.md`.

Do **not** write "tested on iOS" or "works on all devices" until the matching
`DEVICE_REGRESSION.md` row is filled in.

## 5. Assets

| Asset | Path | Size | Use |
|---|---|---|---|
| App icon (vector) | `public/icons/icon.svg` | any | Favicon, manifest |
| App icon 192 | `public/icons/icon-192.png` | 192×192 | Manifest, Apple touch icon |
| App icon 512 | `public/icons/icon-512.png` | 512×512 | Manifest, maskable |
| Social preview | `public/social/og-image.png` | 1200×630 | Open Graph, Twitter card |
| Store banner | `public/social/banner.svg` | 1600×600 | Store header, press kit |

### Screenshots

Screenshots are **generated, not hand-made**, so they cannot drift from the
build. Running the browser suite writes them to `test-results/screenshots/`:

```bash
npm run test:e2e
```

`e2e/visual.spec.js` captures the menu, the tutorial board, a mid-campaign
board, the settings panel, the achievements panel and the result modal, at both
the mobile and desktop viewport. Those files are the screenshots to upload.

A gameplay GIF or video should be recorded from the same build
(`npm run build && npm run preview`) so it matches what players receive.

## 6. Categorisation

- **Genre:** Puzzle / Logic
- **Tags:** untangle, arrows, offline, daily puzzle, brain training, no ads
- **Age rating:** suitable for all ages (no violence, no chat, no purchases)
- **Languages:** English, Bengali
- **Price:** free

## 7. Links

- **Play:** <https://devwitheasy.github.io/arrow-escape/>
- **Source:** <https://github.com/DevWithEasy/arrow-escape>
- **Privacy Policy:** <https://devwitheasy.github.io/arrow-escape/privacy.html>
- **Terms:** <https://devwitheasy.github.io/arrow-escape/terms.html>
- **Support:** see `SUPPORT.md`
- **Version:** see `CHANGELOG.md`

# Device regression matrix

Phase 5.4 requires real-device verification. This file is the record: fill in a
row per device per release. Nothing here can be automated, and claiming it
without testing would be dishonest.

## Minimum supported matrix

| Platform | Browser | Tier | Why it is in the matrix |
|---|---|---|---|
| Android 10+ | Chrome | low-end (≤3 GB RAM) | Worst-case generation and animation cost |
| Android 12+ | Chrome | mid-range | The realistic majority of players |
| Android 14 | Chrome | high-end | Gesture and zoom ceiling |
| iOS 15+ | Safari | iPhone SE (small screen) | Smallest supported viewport |
| iOS 17+ | Safari | iPhone (standard) | Audio unlock and safe-area behaviour |
| iPadOS | Safari | tablet | Landscape and large viewport |
| Windows / Linux | Chrome | desktop | Primary desktop target |
| macOS | Safari | desktop | WebKit differences outside iOS |
| Windows | Firefox | desktop | Second engine for layout and SVG |

## Per-device checklist

Run this list on every row above.

### Boot and PWA

- [ ] Fresh load shows the menu with no layout shift
- [ ] Install prompt / "Add to Home Screen" works
- [ ] Installed app opens standalone (no browser chrome)
- [ ] Offline launch works after the first visit
- [ ] Service worker update does not leave a stale board
- [ ] Icons render correctly at 192px and 512px, maskable crop intact

### Gameplay

- [ ] Tutorial Level 1 clears in one tap
- [ ] Blocked tap costs exactly one heart and shows the collision marker
- [ ] Undo restores arrow, hearts, score and moves
- [ ] Hint, Eraser and Wand each spend exactly one charge
- [ ] Rescue cage opens with the animal animation
- [ ] Relaxed mode never removes a heart
- [ ] Out of hearts shows the revive dialog and locks the board
- [ ] Level complete awards the correct stars and unlocks the next level

### Gestures

- [ ] Single tap plays an arrow (no accidental pan)
- [ ] Drag pans without playing an arrow
- [ ] Pinch zooms around the pinch midpoint
- [ ] Wheel zooms on desktop
- [ ] Fit returns the whole board to the viewport
- [ ] Zoom indicator appears and dismisses correctly
- [ ] Level 100 (26×26, worker-generated) fits on first render
- [ ] Rapid tapping never duplicates or loses an arrow

### Audio

- [ ] Sound plays after the first tap (iOS unlock)
- [ ] Music volume slider changes music only
- [ ] SFX volume slider changes effects only
- [ ] Muting stops music immediately
- [ ] Backgrounding the tab suspends audio
- [ ] Returning to the tab resumes audio and pauses the level

### Accessibility

- [ ] Screen reader reaches every control (see `ACCESSIBILITY.md`)
- [ ] Keyboard-only play completes a level
- [ ] Reduced motion removes decorative animation
- [ ] High contrast mode is readable
- [ ] Monochrome mode is still solvable
- [ ] 200% zoom keeps the board usable

### Performance

- [ ] Startup to interactive under 2 s on a low-end device
- [ ] Level 100 generation does not block input
- [ ] Drag and pinch hold 60 fps (or the device's refresh rate)
- [ ] No visible jank during confetti and cage opening
- [ ] Memory stays flat across 20 consecutive levels

## Recording results

Append one block per device per release:

```
### <date> — <device> / <browser> — release <version>
Status: pass | fail | blocked
Failures:
- <what happened>
Evidence: <screenshot / screen recording path>
```

## Known device gaps

These are the reasons Phase 5.4 cannot be marked complete from this environment:

- No physical Android, iOS or iPadOS device is available in the sandbox.
- Headless Chromium cannot be downloaded here (Playwright CDN is unreachable
  from this network), so the Playwright suite in `e2e/` runs only in CI.
- Safari and Firefox engines are not installed, so WebKit/Gecko-specific
  behaviour is unverified.

Until at least one row of the matrix is filled in with real evidence, treat the
browser suite as the only verification that has actually run.

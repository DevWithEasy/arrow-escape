# Arrow Escape — Accessibility

Phase 5 made accessibility a checked part of the build rather than an afterthought.
`scripts/verify-a11y.mjs` runs in `npm test` and in CI, so the rules below are
enforced on every change.

## What is automated

| Area | Guard | File |
|---|---|---|
| Tabs pattern | `role="tablist"`, `aria-orientation`, `aria-controls`, roving `tabindex`, Arrow/Home/End keys | `verify-a11y.mjs` §1 |
| Live regions | polite + assertive regions exist, are `aria-atomic`, and are visually hidden | `verify-a11y.mjs` §2 |
| Announcements | every gameplay event that matters is announced | `verify-a11y.mjs` §2 |
| Colour independence | hint, blocked and combo each expose a shape/text marker | `verify-a11y.mjs` §3 |
| Touch targets | global 44px rule present; no `!min-h`/`!min-w` below 44px | `verify-a11y.mjs` §4 |
| Keyboard play | arrows are focusable buttons, Enter/Space activates, shortcuts ignore text inputs | `verify-a11y.mjs` §5 |
| Rendered ARIA | SSR output really contains the wiring | `verify-a11y.mjs` §6 |
| Contrast | WCAG AA for text and control outlines, both themes, all chapter accents | `verify-contrast.mjs` |
| Reduced motion | every animation class has a reduced-motion path | `verify-design.mjs` §5 |
| Real-browser touch targets | every visible control measured ≥ 44px | `e2e/visual.spec.js` |
| Real-browser reduced motion | no infinite animation survives the media query | `e2e/visual.spec.js` |
| Font scaling | body type grows with `html { font-size }` | `e2e/visual.spec.js` |

## Screen-reader model

Two live regions, split by urgency:

- **polite** (`role="status"`) — hint used, combo milestone, eraser armed or
  cancelled, wand used, revive.
- **assertive** (`role="alert"`) — heart lost, level complete.

Messages alternate a zero-width space so repeating the same phrase still
re-triggers the region; screen readers ignore identical text updates.

Announcements are cleared when a level (re)starts so a returning user is not read
a message from the previous board.

## Keyboard-only play

Everything is reachable and operable without a pointer:

- `Tab` moves between HUD controls, power-ups and arrows.
- `Enter` / `Space` plays the focused arrow.
- `H` Hint · `E` Eraser · `W` Wand · `G` Guide · `U` Undo · `R` Restart
- `+` / `-` zoom · `0` fit · `Escape` pause or leave
- Arrow keys move between level tabs; `Home` / `End` jump to the ends.
- Shortcuts are ignored while focus is in a text input, and held keys do not
  repeat power-up actions.

## Colour independence

Colour is never the only channel:

- **Hint** — green glow *plus* a dashed ring and an `H` badge on the arrow head.
- **Blocked** — red flash *plus* a shake *plus* an `X` collision marker *plus* a
  text toast and an assertive announcement.
- **Combo** — a text badge (`×3! · 3 combo`) with a flash ring.
- **Arrows** — monochrome mode renders every arrow in one ink colour, so the
  puzzle is solved by geometry and direction, not hue.
- **High contrast** — a colourblind-safe palette (Okabe-Ito) plus stronger
  borders and outline-based shadows instead of blur.

## Motion

`prefers-reduced-motion: reduce` does more than shorten durations:

- decorative loops (sparkles, confetti, rising hearts, blink, breathe, ear
  wiggle) are removed entirely;
- transform animations settle to their resting state;
- feedback the player must perceive keeps a **static** equivalent — the hint
  keeps a solid glow, the collision keeps its marker, the coach ring stays fully
  opaque.

## Contrast

`verify-contrast.mjs` parses `src/styles/tokens.css` and audits declared pairs:

- text pairs ≥ 4.5:1;
- interactive control outlines and focus rings ≥ 3:1;
- both the light and `.high-contrast` themes;
- every chapter accent against the surface it actually sits on.

Decorative card borders are excluded: they are never the sole indicator of a
control, so WCAG 1.4.11 does not apply.

## Manual checks that automation cannot do

These require a person and a real device. Record results in
`DEVICE_REGRESSION.md`.

- [ ] VoiceOver (iOS Safari) reads the menu, tabs, HUD and arrows in a sensible order
- [ ] TalkBack (Android Chrome) announces heart loss and level completion
- [ ] NVDA or JAWS (desktop) reaches every control with Tab and nothing is trapped
- [ ] Screen reader announces the level name when a board opens
- [ ] Switch Access / external keyboard completes a full level
- [ ] 200% browser zoom keeps the board playable without horizontal scroll
- [ ] OS "large text" setting keeps every label readable
- [ ] High-contrast OS theme does not break the in-game high-contrast mode
- [ ] Reduced-motion setting removes all decorative motion (verified in CI, confirm by eye)
- [ ] Colour-blind simulation (protan/deutan/tritan) keeps hint and collision distinguishable

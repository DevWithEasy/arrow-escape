# Arrow Escape — Design system

Phase 4 introduced one source of truth for visual identity. Everything below is
enforced by `scripts/verify-design.mjs` and `scripts/verify-contrast.mjs`.

## Layers

| Layer | File | Responsibility |
|---|---|---|
| Tokens | `src/styles/tokens.css` | Colour, type, spacing, radius, shadow, motion, z-index values |
| Theme | `src/styles/tokens.css` (`.high-contrast`) | Legibility overrides for the high-contrast variant |
| Mapping | `tailwind.config.js` | Exposes tokens as Tailwind utilities (`bg-surface-raised`, `text-ink-muted`, …) |
| Primitives | `src/index.css` (`.ui-*`) | Shared surface, button, icon-button, chip and label classes |
| Screens | `src/components/*.jsx` | Compose primitives; never hard-code palette values |

## Rules

1. **Never write a raw palette class in a component.** `bg-slate-900`,
   `text-white`, `border-blue-600` and friends are rejected by
   `verify-design.mjs`. Use `bg-ink-strong`, `text-ink-inverse`,
   `border-accent`, etc.
2. **Never write a literal duration in CSS.** `animation: bob 1.6s` is rejected.
   Use `var(--dur-bob)`.
3. **Never hard-code a colour in `tailwind.config.js`.** Colours must resolve
   through `token('name')`.
4. **New colour? Add it to `tokens.css` first**, then map it, then use it.
5. **New animation? Add a reduced-motion alternative.** The blanket
   `animation-duration: 0.01ms` rule catches unknown classes, but a deliberate
   static replacement (for example `.animate-hint` keeping a solid glow) is
   required for anything a player must notice.

## Token groups

- **Surfaces** — `surface-canvas`, `surface-raised`, `surface-sunken`,
  `surface-board`, `surface-overlay`, plus explicit translucent variants
  (`surface-raisedT`, `ink-strongT`, `ink-strongSoft`, `line-subtleSoft`).
  Translucency is declared as its own token because CSS custom properties cannot
  be alpha-composed by Tailwind's `/opacity` modifier.
- **Ink** — `ink-strong`, `ink`, `ink-muted`, `ink-faint`, `ink-inverse`.
- **Accent** — `accent`, `accent-strong`, `accent-soft`, `accent-ink`.
- **Semantic** — `success`, `danger`, `warning`, `info`, each with `-soft` and
  `-ink` companions for notices.
- **Borders** — `border-subtle` and `border-strong` are *decorative* (card
  edges, dividers, hover emphasis). `border-control` is the *interactive*
  outline and is the only border audited at 3:1. `border-focus` is the focus
  ring.
- **Type** — `text-2xs` … `text-3xl` in `rem`, so browser and OS font-size
  settings scale the whole UI. Line heights come from `leading-tight`,
  `leading-snug`, `leading-normal`.
- **Spacing** — `space-1` … `space-10`.
- **Radii** — `radius-xs` … `radius-full`.
- **Shadows** — `shadow-xs` … `shadow-xl`. In high-contrast mode shadows become
  hard outlines instead of blur.
- **Motion** — `dur-instant` … `dur-slower` plus named effect durations
  (`dur-blip`, `dur-shake`, `dur-sparkle`, `dur-loop-fast`, `dur-float`,
  `dur-loop`, `dur-bob`, `dur-breathe`, `dur-ear`, `dur-blink`); easings
  `ease-standard`, `ease-out`, `ease-spring`.
- **Z-index** — `raised`, `sticky`, `overlay`, `modal`, `toast`, `confetti`.

## Chapter themes

`src/game/chapters.js` maps campaign level ranges to six chapters
(First Escape, Meadow, River, Canyon, Summit, Legend). Each chapter declares a
`theme` class defined in `src/index.css`, which sets `--chapter-bg`,
`--chapter-dot`, `--chapter-accent`, `--chapter-accent-soft` and
`--chapter-ink`.

Applying the class to a container (the game screen, the generation loader)
re-themes the board surface, the dot grid, the progress bar and the menu brand
mark without touching generation logic. Chapter metadata is presentation-only:
the generator never imports it, so re-theming cannot change board determinism.

Chapter coverage is verified contiguous from level 1 to the final level, and
out-of-range indices clamp rather than throw.

## Contrast

`scripts/verify-contrast.mjs` parses the token file and audits declared pairs
against WCAG 2.1 AA:

- text pairs require **4.5:1**;
- interactive control outlines and focus rings require **3:1**;
- both the light and `.high-contrast` themes are audited;
- each chapter accent is audited against the surface it actually sits on
  (white for the light chapters, `#0f172a` for Legend).

Decorative borders are deliberately excluded: they are never the sole indicator
of a control, so WCAG 1.4.11 does not apply to them.

## Motion and reduced motion

Animations are layered so each layer can be removed independently — for example
a rescue animal has an idle bob, a breathing scale, an ear wiggle and a blink.

`prefers-reduced-motion: reduce` does more than shorten durations:

- decorative particles, confetti, rising hearts, blink, breathe and ear wiggle
  are hidden entirely;
- transform-driven animations (bob, happy jump, star pop, victory pop, cage
  swing) are removed, leaving the final resting state;
- feedback that a player must perceive keeps a **static** alternative: the hint
  keeps a solid glow instead of pulsing, the collision keeps its marker instead
  of shaking, and the coach ring stays fully opaque.

## Accessibility notes

- Type is `rem`-based, so OS/browser text scaling works.
- Touch targets stay at least 44px on coarse pointers and small viewports.
- High-contrast mode removes shadows in favour of outlines, which also helps
  users with low vision on cheap displays.
- Small viewports (≤380px) tighten spacing and radii but never shrink type
  below the token minimum.

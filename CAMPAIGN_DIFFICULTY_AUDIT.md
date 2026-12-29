# Campaign difficulty audit — Phase 3.3 baseline

This audit records the deterministic generated campaign after Phase 2. It is a quantitative review, not a substitute for the external first-time-player playtest required by the roadmap.

## Scope

- 90 generated campaign levels (11–100)
- 10 handcrafted tutorials audited separately by `scripts/verify-tutorial.mjs`
- Board size, generated arrow count, bent-path count, cage presence, initial free-arrow pressure, solver solution length, and generation status

## Baseline findings

- All 90 generated boards are solvable and pass geometry/overlap/ray checks.
- Board size rises from 13×13 at Level 11 to 26×26 at Level 100; this is the intentional upper tail of the generated campaign.
- Arrow count rises generally with board size, but the curve is not monotonic by design. Smaller-count levels provide recovery beats between dense levels.
- All generated arrows are multi-segment/bent paths in the current audit. This means path complexity is already part of the campaign, but it also means future tuning should vary free-arrow pressure and cage placement rather than assuming a mix of straight and bent arrows exists.
- Initial free-arrow pressure varies from 0.10 at Level 59 to 0.53 at Level 56. Level 59 is the clearest order-pressure outlier and should be watched in playtest; it is valid and solvable, so it is retained rather than silently reseeded.
- Cage levels appear at 20, 30, 40, 50, 60, 70, 80, 90 and 100 in the generated campaign. This provides a regular every-ten-level checkpoint cadence, separate from the handcrafted rescue lesson at Level 8.
- Generated levels are all `generationStatus: generated`; no fallback boards are present in the campaign.

## Outlier review

| Signal | Level(s) | Review decision |
|---|---:|---|
| Lowest initial free-arrow pressure | 59 (0.10) | Keep for Phase 3.3 baseline; mark as high-attention playtest candidate. Do not change a deterministic board without player evidence. |
| Highest initial free-arrow pressure | 56 (0.53) | Keep as a recovery/confidence beat before Expert-tier cage checkpoint at 60. |
| Final size and density | 100 (26×26, 79 arrows) | Keep as the explicit Legend finale. It is intentionally a final-series outlier, not a chapter-transition surprise. |
| Board-size increase | 91 → 92 (24×24 → 25×25) | Document as the upper-tail transition; playtest must check zoom/Fit readability. |
| Final board-size increase | 98 → 99 (25×25 → 26×26) | Document as the Legend finale approach; no automatic seed change. |

## Decision

No generated level is changed in this baseline. The campaign has valid difficulty signals and a deliberate final-series outlier cluster, but no evidence yet that a particular board is unfair. Reseeding now would replace a reproducible puzzle without player evidence and would make future comparisons harder.

## Required external validation

- Playtest representative levels from every tier, including Levels 20, 40, 59, 70, 90, 92 and 100.
- Record very easy, unnecessarily long, unfair-feeling, visually confusing, and power-up-dependent experiences.
- Re-run `npm run test:levels` and `npm run test:tutorial` after any accepted seed/config change.
- If an outlier is adjusted, update this file with the old/new seed, reason, and player observation; never silently replace a board.

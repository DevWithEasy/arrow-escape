# Campaign difficulty rubric

Phase 3 defines difficulty as an interaction of board size, arrow count, path complexity, free-arrow pressure, rescue-cage presence, and decision depth. Board size is only one signal; a smaller board with longer paths and fewer safe exits can be harder than a larger sparse board.

## Quantitative rubric

- **Board size:** the active mask's width and height. Larger boards increase visual scanning and exit distance but do not automatically increase decision depth.
- **Arrow count:** the number of arrows after generation. More arrows generally increase the number of blockers and the chance that a locally safe-looking tap becomes wrong.
- **Path complexity:** multi-segment arrows are counted separately from single-cell arrows. Longer arrows occupy more space and create more collision geometry, so path length is tracked independently of count.
- **Free-arrow pressure:** the number of currently free arrows relative to remaining arrows. A high ratio gives the player multiple plausible next moves; a low ratio makes order and look-ahead more important.
- **Cage pressure:** rescue-cage presence is a separate multiplier because the cage can turn an otherwise clear ray into a blocked move.
- **Decision depth:** the solver solution length and the number of blocked candidates at each state. The rubric records the generated solution length, not a claim that every player experiences the same optimal path.
- **Readability:** the final score is a tuning aid, not a replacement for playtesting. Tutorial levels are excluded from generated-tier comparisons because their purpose is instruction rather than challenge.

## Tier targets

| Tier | Level range | Board target | Arrow target | Complexity | Cage target | Expected experience |
|---|---:|---:|---:|---|---:|---|
| Tutorial | 1–10 | handcrafted | handcrafted | explicit lesson | one rescue lesson | learn one mechanic at a time |
| Tricky | 11–30 | 9–13 | 16–25 | 1–2 segments; mostly open exits | sparse | establish scanning and ordering |
| Expert | 31–60 | 12–16 | 24–38 | mixed bent paths | occasional | require two- or three-step planning |
| Master | 61–85 | 15–19 | 34–48 | longer paths and lower free-arrow pressure | regular | punish shallow local choices |
| Master+ | 86–99 | 18–22 | 42–58 | dense masks and long paths | regular | combine cage, order and combo pressure |
| Legend | 100 | 23–24 | 60–70 | maximum mobile-readable density | regular | final generated challenge, not an automatic difficulty spike |

The exact generated values remain deterministic and validated by `npm run test:levels`; targets are a rubric for review, not permission to emit an invalid board. The current campaign contains 10 handcrafted tutorials and 90 generated levels, with a maximum board size of 24×24 and all generated levels solvable.

## Tuning rules

1. Do not raise difficulty only by increasing board size or arrow count. A level must also have a deliberate path/order or cage pressure goal.
2. Keep at least one clear free-arrow choice at the start of each generated tier transition; the first move should communicate the board before punishing the player.
3. Prefer a gradual change in one dimension at a time. If size increases, do not also increase both path length and cage density unless the level is intentionally a checkpoint.
4. Keep tutorial boards outside the generated difficulty curve. Tutorial completion is instructional, not a proxy for campaign difficulty.
5. Record the reason for a manual level override in `CAMPAIGN_LEVEL_NOTES.md`; do not silently replace a generated board.
6. Treat the generated solution as an automated lower bound on decision depth. Real difficulty still needs first-time-player and replay playtests.

## Verification

`npm run test:levels` verifies every generated campaign level for solvability, geometry, overlap, ray safety, deterministic seeds, and per-tier generation timing. `npm run test:tutorial` verifies the ten handcrafted lessons separately. Quantitative rubric values are reported by the level validator so a future curve change can be compared against this baseline instead of judged only by visual density.

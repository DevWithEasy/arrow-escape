# Campaign structure

## Chapter map

| Chapter | Levels | Count | Purpose | Visual identity | Milestone cadence |
|---|---:|---:|---|---|---|
| Starter — First Escape | 1–10 | 10 | Open with dense 10–15 arrow boards and build scanning, order and rescue skills | Bright tutorial meadow; short objective banner | Arrow count ramps 10–15 before the chapter transition |
| Chapter 1 — Meadow | 11–30 | 20 | Establish scanning, order and first rescue decisions | Soft green fields, rounded paths, sparse decorations | Chapter intro at 11; rescue checkpoints at 15, 20, 25 |
| Chapter 2 — River | 31–60 | 30 | Mix bent paths with cage pressure and longer planning | Blue water bands, reeds, gentle horizontal flow | Chapter intro at 31; rescue checkpoints at 35, 40, 45, 50, 55 |
| Chapter 3 — Canyon | 61–85 | 25 | Introduce dense masks and multi-step order decisions | Warm sandstone, layered cliffs, directional echoes | Chapter intro at 61; rescue checkpoints at 65, 70, 75, 80 |
| Chapter 4 — Summit | 86–99 | 14 | Combine all learned mechanics before the final challenge | Cool high-altitude palette, narrow ledges, crisp highlights | Chapter intro at 86; rescue checkpoints at 90, 95 |
| Final — Legend | 100 | 1 | Deliver a readable final generated challenge | Summit crown, restrained celebration, clear start and goal | Final generated boss-style level |

## Handcrafted and generated balance

All 100 campaign levels are generated from deterministic configs so every board remains reproducible and validated. The ten-lesson handcrafted tutorial stays separate from the campaign and is always available from the menu's "Replay tutorial" action. A milestone is a pacing role, not permission to replace a generated board: milestone levels must still pass the same solvability, geometry, overlap, cage-ray, and timing checks.

Manual level overrides are exceptional. If a generated level needs one, add the level number and a concise reason to the override section below before changing its seed or config. Do not silently replace a board merely because it is visually busy.

## Unlock and rescue pacing

- A normal clear unlocks exactly the next campaign level. Relaxed clears can unlock progress but award at most one star and do not create normal-mode records.
- Replay never removes unlocks or lowers stars. Best scores and total stars remain cumulative.
- Rescue levels are checkpoints, not every-level interruptions. The target cadence is roughly one rescue level every five levels in Chapters 1–4, with no two rescue levels back-to-back.
- The first rescue board is Level 10, closing the Starter chapter before generated rescue checkpoints begin. The cage is introduced as a solid blocker, not as a hidden rule.
- Chapter transitions should be readable as a change in board language rather than only a change in difficulty numbers. The first level of each chapter should retain a clear free-arrow choice so the player can orient before the new pattern is tested.

## Level numbering and UI rules

- Campaign numbering is one-based in the UI and stable across migrations.
- Campaign levels 1–10 are selectable generated puzzles. The optional ten-lesson tutorial is replayable from the menu and does not grant campaign unlocks, stars or best scores.
- The level selector groups levels by the chapters above. Chapter labels and visual identity belong in presentation metadata, not in generation logic.
- No chapter transition may reduce board readability: generated levels remain capped at 24×24 and must pass the campaign validator.
- Endless mode is separate from the campaign chapters and does not consume campaign unlocks.

## Review checklist

- [ ] Each chapter has one sentence of purpose and one visual identity.
- [ ] Each generated tier has at least one clear starting exit at transition levels.
- [ ] Rescue cadence is spaced and does not create two consecutive cage checkpoints.
- [ ] Tutorial completion and normal campaign progression remain distinct.
- [ ] Manual override, if any, is documented before its seed/config changes.
- [ ] Full campaign validation passes after structure or seed changes.

## Manual overrides

None. The current campaign uses 100 deterministic generated levels; the handcrafted tutorial remains a separate optional mode.

// Precomputed campaign configuration. Keeping this table separate from the
// generator avoids running shape-mask generation during module initialization.
// Every level starts dense and challenging right from Level 1 (22+ arrows),
// and both the arrow count and the dependency depth climb steadily across all
// 100 levels up to 118+ arrows at Legend without dipping on shaped boards.
// The handcrafted lessons live separately in
// tutorialLevels.js and are reachable from the menu's "Replay tutorial" action.
const ROWS = [
  // Starter (1–10): 22 -> 36 arrows, dense coiled boards from Level 1
  [12, "rect", 22, "Starter · Tangle", 322187, null],
  [13, "rect", 24, "Starter · Tangle", 539564, null],
  [14, "circle", 25, "Starter · Orbit", 5993391, null],
  [14, "rect", 27, "Starter · Tangle", 764957, null],
  [15, "circle", 29, "Starter · Orbit", 353961, null],
  [15, "rect", 30, "Starter · Tangle", 466511, null],
  [16, "circle", 32, "Starter · Orbit", 683888, null],
  [16, "rect", 33, "Starter · Tangle", 482349, null],
  [16, "rect", 35, "Starter · Tangle", 594997, null],
  [17, "rescue", 36, "Starter · Animal Rescue", 393458, "sheep"],

  // Meadow (11–30): 37 -> 56 arrows, compact shapes matched to capacity
  [24, "camel", 37, "Tricky · Camel Maze", 2696433666, null],
  [24, "leaf", 38, "Tricky · Wild Leaf", 312799797, null],
  [25, "heart", 39, "Tricky · Heart Knot", 1776104549, null],
  [25, "camel", 40, "Tricky · Camel Maze", 3823349405, null],
  [25, "rescue", 41, "Tricky · Animal Rescue", 952522664, "penguin"],
  [25, "diamond", 42, "Tricky · Gemstone", 3749866874, null],
  [26, "heart", 43, "Tricky · Heart Knot", 4271026510, null],
  [26, "camel", 44, "Tricky · Camel Maze", 2359328878, null],
  [26, "circle", 45, "Tricky · Orbit", 2021732054, null],
  [26, "rescue", 46, "Tricky · Animal Rescue", 87654527, "sheep"],
  [26, "heart", 47, "Tricky · Heart Knot", 1824499980, null],
  [26, "diamond", 48, "Tricky · Gemstone", 2132263498, null],
  [26, "leaf", 49, "Tricky · Wild Leaf", 3724969465, null],
  [26, "heart", 50, "Tricky · Heart Knot", 1925879937, null],
  [26, "rescue", 51, "Tricky · Animal Rescue", 3856608725, "penguin"],
  [26, "leaf", 52, "Tricky · Wild Leaf", 3433831137, null],
  [26, "diamond", 53, "Tricky · Gemstone", 1469884182, null],
  [26, "circle", 54, "Tricky · Orbit", 3742335386, null],
  [26, "leaf", 55, "Tricky · Wild Leaf", 2722360656, null],
  [26, "rect", 56, "Tricky · Tangle", 3939551226, null],

  // River (31–60): 57 -> 86 arrows
  [26, "diamond", 57, "Expert · Gemstone", 2111223081, null],
  [26, "circle", 58, "Expert · Orbit", 557254705, null],
  [26, "rect", 59, "Expert · Tangle", 3831860872, null],
  [26, "circle", 60, "Expert · Orbit", 1933070167, null],
  [26, "rescue", 61, "Expert · Animal Rescue", 1710702017, "sheep"],
  [26, "circle", 62, "Expert · Orbit", 226202692, null],
  [26, "rect", 63, "Expert · Tangle", 1102343782, null],
  [26, "circle", 64, "Expert · Orbit", 3609623774, null],
  [26, "rect", 65, "Expert · Tangle", 3496680815, null],
  [26, "rescue", 66, "Expert · Animal Rescue", 920943671, "penguin"],
  [26, "circle", 67, "Expert · Orbit", 1671629711, null],
  [26, "rect", 68, "Expert · Tangle", 583443457, null],
  [26, "circle", 69, "Expert · Orbit", 2514991345, null],
  [26, "rect", 70, "Expert · Tangle", 2230658552, null],
  [26, "rescue", 71, "Expert · Animal Rescue", 1235620, "sheep"],
  [26, "circle", 72, "Expert · Orbit", 653465427, null],
  [26, "rect", 73, "Expert · Tangle", 3890479007, null],
  [26, "circle", 74, "Expert · Orbit", 3669411812, null],
  [26, "rect", 75, "Expert · Tangle", 1369684280, null],
  [26, "rescue", 76, "Expert · Animal Rescue", 2626343960, "penguin"],
  [26, "rect", 77, "Expert · Tangle", 3985652193, null],
  [26, "rect", 78, "Expert · Tangle", 3566990034, null],
  [26, "rect", 79, "Expert · Tangle", 3898814095, null],
  [26, "rect", 80, "Expert · Tangle", 762408435, null],
  [26, "rescue", 81, "Expert · Animal Rescue", 1607698927, "sheep"],
  [26, "rect", 82, "Expert · Tangle", 384544284, null],
  [26, "rect", 83, "Expert · Tangle", 3615655196, null],
  [26, "rect", 84, "Expert · Tangle", 2613397253, null],
  [26, "rect", 85, "Expert · Tangle", 1373810098, null],
  [26, "rect", 86, "Expert · Tangle", 1920053232, null],

  // Canyon (61–85): 87 -> 110 arrows
  [26, "rect", 87, "Master · Tangle", 799553671, null],
  [26, "rect", 88, "Master · Tangle", 3592403130, null],
  [26, "rect", 89, "Master · Tangle", 733410524, null],
  [26, "rect", 90, "Master · Tangle", 3996517598, null],
  [26, "rescue", 91, "Master · Animal Rescue", 2328584348, "penguin"],
  [26, "rect", 92, "Master · Tangle", 3928579189, null],
  [26, "rect", 93, "Master · Tangle", 2192365600, null],
  [26, "rect", 94, "Master · Tangle", 792997069, null],
  [26, "rect", 95, "Master · Tangle", 3618622667, null],
  [26, "rescue", 96, "Master · Animal Rescue", 3962724201, "sheep"],
  [26, "rect", 97, "Master · Tangle", 715629602, null],
  [26, "rect", 98, "Master · Tangle", 3013903411, null],
  [26, "rect", 99, "Master · Tangle", 1817656182, null],
  [26, "rect", 100, "Master · Tangle", 997242346, null],
  [26, "rescue", 101, "Master · Animal Rescue", 3489201029, "penguin"],
  [26, "rect", 102, "Master · Tangle", 532259916, null],
  [26, "rect", 103, "Master · Tangle", 2423091461, null],
  [26, "rect", 104, "Master · Tangle", 2140643442, null],
  [26, "rect", 105, "Master · Tangle", 2738752626, null],
  [26, "rescue", 106, "Master · Animal Rescue", 3869694515, "sheep"],
  [26, "rect", 107, "Master · Tangle", 1968275024, null],
  [26, "rect", 108, "Master · Tangle", 178630764, null],
  [26, "rect", 108, "Master · Tangle", 2334720054, null],
  [26, "rect", 109, "Master · Tangle", 12685339, null],
  [26, "rect", 110, "Master · Tangle", 2854125939, null],

  // Summit (86–99) & Legend (100): 110 -> 120 arrows
  [26, "rect", 110, "Legend · Tangle", 2807815901, null],
  [26, "rect", 111, "Legend · Tangle", 1600555284, null],
  [26, "rect", 111, "Legend · Tangle", 1292237992, null],
  [26, "rect", 112, "Legend · Tangle", 1790327990, null],
  [26, "rescue", 112, "Legend · Animal Rescue", 4242886999, "penguin"],
  [26, "rect", 113, "Legend · Tangle", 375708526, null],
  [26, "rect", 114, "Legend · Tangle", 1182735717, null],
  [26, "rect", 114, "Legend · Tangle", 1867446746, null],
  [26, "rect", 115, "Legend · Tangle", 1551147183, null],
  [26, "rescue", 115, "Legend · Animal Rescue", 2505351039, "sheep"],
  [26, "rect", 116, "Legend · Tangle", 184547933, null],
  [26, "rect", 117, "Legend · Tangle", 2013597456, null],
  [26, "rect", 118, "Legend · Tangle", 1924137716, null],
  [26, "rect", 119, "Legend · Tangle", 99322665, null],
  [26, "rect", 120, "Legend · Grand Maze", 3533806557, null],
];

// Tangling ramp: starts very tough right from Level 1 (0.84) so every puzzle
// demands careful tracing and multi-step planning, reaching 1.0 by late game.
function campaignDifficulty(index) {
  if (index <= 9) return 0.84 + index * 0.008;
  const points = [[10, 0.92], [29, 0.95], [59, 0.98], [84, 0.995], [99, 1]];
  for (let i = 0; i < points.length - 1; i++) {
    const [i0, v0] = points[i];
    const [i1, v1] = points[i + 1];
    if (index <= i1) return v0 + ((index - i0) / (i1 - i0)) * (v1 - v0);
  }
  return 1;
}

export const LEVELS = ROWS.map(([size, shape, target, label, seed, animal], index) => ({
  size,
  shape,
  target,
  difficulty: campaignDifficulty(index),
  label,
  seed,
  strictMask: true,
  ...(animal ? { animal } : {}),
}));

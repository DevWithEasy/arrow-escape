// Precomputed campaign configuration. Keeping this table separate from the
// generator avoids running shape-mask generation during module initialization.
// The campaign opens with dense 10–15 arrow boards, then the arrow budget
// trends upward across the full 100 levels. Shaped boards (circle, leaf,
// diamond, camel, heart) rotate through the campaign; low-capacity shapes
// appear while the budget still fits them, so the count may dip briefly
// when the board shape changes, but every chapter trends harder than the
// previous one. Difficulty also ramps the tangling itself: arrows coil
// more, heads bury in other arrows' exit corridors, and fewer arrows sit
// free on move 1, so the first exit is genuinely hard to spot late on.
// The handcrafted lessons live separately in
// tutorialLevels.js and are reachable from the menu's "Replay tutorial" action.
const ROWS = [
  [8,"rect",11,"Starter · Tangle",322187,null],
  [8,"rect",11,"Starter · Tangle",539564,null],
  [9,"circle",12,"Starter · Orbit",5993391,null],
  [9,"rect",12,"Starter · Tangle",764957,null],
  [10,"circle",13,"Starter · Orbit",353961,null],
  [10,"rect",13,"Starter · Tangle",466511,null],
  [11,"circle",14,"Starter · Orbit",683888,null],
  [11,"rect",14,"Starter · Tangle",482349,null],
  [12,"rect",15,"Starter · Tangle",594997,null],
  [12,"rescue",15,"Starter · Animal Rescue",393458,"sheep"],
  [14,"leaf",17,"Tricky · Wild Leaf",2696433666,null],
  [14,"circle",19,"Tricky · Orbit",312799797,null],
  [14,"rect",20,"Tricky · Tangle",1776104549,null],
  [15,"leaf",18,"Tricky · Wild Leaf",3823349405,null],
  [15,"circle",20,"Tricky · Orbit",952522664,null],
  [15,"rect",22,"Tricky · Tangle",3749866874,null],
  [16,"heart",16,"Tricky · Heart Knot",4271026510,null],
  [16,"diamond",18,"Tricky · Gemstone",2359328878,null],
  [16,"leaf",21,"Tricky · Wild Leaf",2021732054,null],
  [17,"rescue",23,"Tricky · Animal Rescue",87654527,"penguin"],
  [17,"camel",16,"Tricky · Camel Maze",1824499980,null],
  [17,"circle",24,"Tricky · Orbit",2132263498,null],
  [18,"rect",25,"Tricky · Tangle",3724969465,null],
  [18,"camel",19,"Tricky · Camel Maze",1925879937,null],
  [18,"heart",20,"Tricky · Heart Knot",3856608725,null],
  [19,"diamond",25,"Tricky · Gemstone",3433831137,null],
  [19,"leaf",26,"Tricky · Wild Leaf",1469884182,null],
  [19,"camel",21,"Tricky · Camel Maze",3742335386,null],
  [20,"circle",27,"Tricky · Orbit",2722360656,null],
  [20,"rescue",28,"Tricky · Animal Rescue",3939551226,"sheep"],
  [20,"rect",28,"Expert · Tangle",2111222980,null],
  [21,"camel",23,"Expert · Camel Maze",557254705,null],
  [21,"heart",26,"Expert · Heart Knot",3831860872,null],
  [21,"diamond",29,"Expert · Gemstone",1933070167,null],
  [22,"leaf",29,"Expert · Wild Leaf",1710702017,null],
  [22,"camel",25,"Expert · Camel Maze",226202692,null],
  [22,"circle",31,"Expert · Orbit",1102343782,null],
  [23,"rect",32,"Expert · Tangle",3609623774,null],
  [23,"camel",27,"Expert · Camel Maze",3496680815,null],
  [23,"rescue",32,"Expert · Animal Rescue",920943671,"penguin"],
  [24,"heart",28,"Expert · Heart Knot",1671629711,null],
  [24,"diamond",33,"Expert · Gemstone",583443457,null],
  [24,"leaf",33,"Expert · Wild Leaf",2514991345,null],
  [25,"camel",30,"Expert · Camel Maze",2230658552,null],
  [25,"circle",35,"Expert · Orbit",1235620,null],
  [25,"rect",36,"Expert · Tangle",653465225,null],
  [26,"camel",32,"Expert · Camel Maze",3890479007,null],
  [26,"heart",34,"Expert · Heart Knot",3669411509,null],
  [26,"diamond",36,"Expert · Gemstone",1369684280,null],
  [26,"rescue",37,"Expert · Animal Rescue",2626343960,"sheep"],
  [26,"leaf",38,"Expert · Wild Leaf",3985652193,null],
  [26,"camel",32,"Expert · Camel Maze",3566990034,null],
  [26,"circle",39,"Expert · Orbit",3898814095,null],
  [26,"rect",40,"Expert · Tangle",762408435,null],
  [26,"camel",33,"Expert · Camel Maze",1607698927,null],
  [26,"heart",37,"Expert · Heart Knot",384544284,null],
  [26,"diamond",41,"Expert · Gemstone",3615655196,null],
  [26,"leaf",41,"Expert · Wild Leaf",2613397253,null],
  [26,"camel",34,"Expert · Camel Maze",1373810098,null],
  [26,"rescue",42,"Expert · Animal Rescue",1920053232,"penguin"],
  [26,"circle",43,"Master · Orbit",799553671,null],
  [26,"rect",44,"Master · Tangle",3592403130,null],
  [26,"heart",39,"Master · Heart Knot",733410524,null],
  [26,"diamond",44,"Master · Gemstone",3996517598,null],
  [26,"leaf",44,"Master · Wild Leaf",2328584348,null],
  [26,"circle",46,"Master · Orbit",3928579189,null],
  [26,"rect",47,"Master · Tangle",2192365600,null],
  [26,"heart",40,"Master · Heart Knot",792997069,null],
  [26,"diamond",45,"Master · Gemstone",3618622667,null],
  [26,"rescue",48,"Master · Animal Rescue",3962724201,"sheep"],
  [26,"leaf",46,"Master · Wild Leaf",715629602,null],
  [26,"circle",49,"Master · Orbit",3013903411,null],
  [26,"rect",50,"Master · Tangle",1817656182,null],
  [26,"diamond",46,"Master · Gemstone",997242346,null],
  [26,"leaf",47,"Master · Wild Leaf",3489201029,null],
  [26,"circle",52,"Master · Orbit",532259916,null],
  [26,"rect",53,"Master · Tangle",2423091461,null],
  [26,"diamond",47,"Master · Gemstone",2140643442,null],
  [26,"leaf",48,"Master · Wild Leaf",2738752626,null],
  [26,"rescue",54,"Master · Animal Rescue",3869694515,"penguin"],
  [26,"circle",55,"Master · Orbit",1968275024,null],
  [26,"rect",56,"Master · Tangle",178630764,null],
  [26,"circle",56,"Master · Orbit",2334720054,null],
  [26,"rect",57,"Master · Tangle",12685339,null],
  [26,"circle",56,"Master · Orbit",2854125939,null],
  [26,"rect",59,"Legend · Tangle",2807815901,null],
  [26,"circle",57,"Legend · Orbit",1600555284,null],
  [26,"rect",60,"Legend · Tangle",1292237992,null],
  [26,"circle",58,"Legend · Orbit",1790327990,null],
  [26,"rescue",61,"Legend · Animal Rescue",4242886999,"sheep"],
  [26,"rect",62,"Legend · Tangle",375708526,null],
  [26,"circle",59,"Legend · Orbit",1182735717,null],
  [26,"rect",63,"Legend · Tangle",1867446645,null],
  [26,"circle",60,"Legend · Orbit",1551147183,null],
  [26,"rect",64,"Legend · Tangle",2505351039,null],
  [26,"circle",61,"Legend · Orbit",184547933,null],
  [26,"rect",65,"Legend · Tangle",2013597456,null],
  [26,"rect",66,"Legend · Tangle",1924137716,null],
  [26,"rect",67,"Legend · Tangle",99322665,null],
  [26,"rescue",68,"Legend · Animal Rescue",3533806052,"penguin"],
];

// Tangling ramp: starts tough right from Level 1 so every board requires
// careful reading and multi-step planning, ramping toward maximum density.
function campaignDifficulty(index) {
  if (index <= 9) return 0.72 + index * 0.014;
  const points = [[10, 0.85], [29, 0.92], [59, 0.96], [84, 0.99], [99, 1]];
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

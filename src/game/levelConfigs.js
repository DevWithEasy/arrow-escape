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
  [7,"rect",10,"Starter · Tangle",322187,null],
  [7,"rect",11,"Starter · Tangle",539564,null],
  [8,"circle",11,"Starter · Orbit",5993391,null],
  [8,"rect",12,"Starter · Tangle",764860,null],
  [9,"circle",12,"Starter · Orbit",353864,null],
  [9,"rect",13,"Starter · Tangle",466511,null],
  [10,"circle",13,"Starter · Orbit",683888,null],
  [10,"rect",14,"Starter · Tangle",482349,null],
  [11,"rect",15,"Starter · Tangle",594997,null],
  [12,"rescue",15,"Starter · Animal Rescue",393458,"sheep"],
  [14,"leaf",15,"Tricky · Wild Leaf",2696433666,null],
  [14,"circle",16,"Tricky · Orbit",312799797,null],
  [14,"rect",17,"Tricky · Tangle",1776104549,null],
  [15,"leaf",15,"Tricky · Wild Leaf",3823349405,null],
  [15,"circle",17,"Tricky · Orbit",952522664,null],
  [15,"rect",18,"Tricky · Tangle",3749866874,null],
  [16,"heart",13,"Tricky · Heart Knot",4271026510,null],
  [16,"diamond",14,"Tricky · Gemstone",2359328878,null],
  [16,"leaf",17,"Tricky · Wild Leaf",2021732054,null],
  [17,"rescue",19,"Tricky · Animal Rescue",87654527,"penguin"],
  [17,"camel",13,"Tricky · Camel Maze",1824499980,null],
  [17,"circle",20,"Tricky · Orbit",2132263498,null],
  [18,"rect",20,"Tricky · Tangle",3724969465,null],
  [18,"camel",17,"Tricky · Camel Maze",1925879937,null],
  [18,"heart",17,"Tricky · Heart Knot",3856608725,null],
  [19,"diamond",21,"Tricky · Gemstone",3433831137,null],
  [19,"leaf",22,"Tricky · Wild Leaf",1469884182,null],
  [19,"camel",18,"Tricky · Camel Maze",3742335386,null],
  [20,"circle",23,"Tricky · Orbit",2722360656,null],
  [20,"rescue",23,"Tricky · Animal Rescue",3939551226,"sheep"],
  [20,"rect",23,"Expert · Tangle",2111222980,null],
  [21,"camel",20,"Expert · Camel Maze",557254705,null],
  [21,"heart",22,"Expert · Heart Knot",3831860872,null],
  [21,"diamond",25,"Expert · Gemstone",1933070167,null],
  [22,"leaf",25,"Expert · Wild Leaf",1710702017,null],
  [22,"camel",21,"Expert · Camel Maze",226202692,null],
  [22,"circle",26,"Expert · Orbit",1102343782,null],
  [23,"rect",26,"Expert · Tangle",3609623774,null],
  [23,"camel",24,"Expert · Camel Maze",3496680815,null],
  [23,"rescue",27,"Expert · Animal Rescue",920943671,"penguin"],
  [24,"heart",23,"Expert · Heart Knot",1671629711,null],
  [24,"diamond",28,"Expert · Gemstone",583443457,null],
  [24,"leaf",28,"Expert · Wild Leaf",2514991345,null],
  [25,"camel",27,"Expert · Camel Maze",2230658552,null],
  [25,"circle",29,"Expert · Orbit",1235620,null],
  [25,"rect",29,"Expert · Tangle",653465225,null],
  [26,"camel",28,"Expert · Camel Maze",3890479007,null],
  [26,"heart",30,"Expert · Heart Knot",3669411509,null],
  [26,"diamond",31,"Expert · Gemstone",1369684280,null],
  [26,"rescue",31,"Expert · Animal Rescue",2626343960,"sheep"],
  [26,"leaf",32,"Expert · Wild Leaf",3985652193,null],
  [26,"camel",28,"Expert · Camel Maze",3566990034,null],
  [26,"circle",33,"Expert · Orbit",3898814095,null],
  [26,"rect",33,"Expert · Tangle",762408435,null],
  [26,"camel",28,"Expert · Camel Maze",1607698927,null],
  [26,"heart",33,"Expert · Heart Knot",384544284,null],
  [26,"diamond",35,"Expert · Gemstone",3615655196,null],
  [26,"leaf",35,"Expert · Wild Leaf",2613397253,null],
  [26,"camel",28,"Expert · Camel Maze",1373810098,null],
  [26,"rescue",36,"Expert · Animal Rescue",1920053232,"penguin"],
  [26,"circle",37,"Master · Orbit",799553671,null],
  [26,"rect",37,"Master · Tangle",3592403130,null],
  [26,"heart",33,"Master · Heart Knot",733410524,null],
  [26,"diamond",38,"Master · Gemstone",3996517598,null],
  [26,"leaf",38,"Master · Wild Leaf",2328584348,null],
  [26,"circle",39,"Master · Orbit",3928579189,null],
  [26,"rect",40,"Master · Tangle",2192365600,null],
  [26,"heart",33,"Master · Heart Knot",792997069,null],
  [26,"diamond",38,"Master · Gemstone",3618622667,null],
  [26,"rescue",41,"Master · Animal Rescue",3962724201,"sheep"],
  [26,"leaf",38,"Master · Wild Leaf",715629602,null],
  [26,"circle",42,"Master · Orbit",3013903411,null],
  [26,"rect",43,"Master · Tangle",1817656182,null],
  [26,"diamond",38,"Master · Gemstone",997242346,null],
  [26,"leaf",38,"Master · Wild Leaf",3489201029,null],
  [26,"circle",45,"Master · Orbit",532259916,null],
  [26,"rect",45,"Master · Tangle",2423091461,null],
  [26,"diamond",38,"Master · Gemstone",2140643442,null],
  [26,"leaf",38,"Master · Wild Leaf",2738752626,null],
  [26,"rescue",47,"Master · Animal Rescue",3869694515,"penguin"],
  [26,"circle",48,"Master · Orbit",1968275024,null],
  [26,"rect",48,"Master · Tangle",178630764,null],
  [26,"circle",48,"Master · Orbit",2334720054,null],
  [26,"rect",49,"Master · Tangle",12685339,null],
  [26,"circle",48,"Master · Orbit",2854125939,null],
  [26,"rect",51,"Legend · Tangle",2807815901,null],
  [26,"circle",48,"Legend · Orbit",1600555284,null],
  [26,"rect",52,"Legend · Tangle",1292237992,null],
  [26,"circle",48,"Legend · Orbit",1790327990,null],
  [26,"rescue",53,"Legend · Animal Rescue",4242886999,"sheep"],
  [26,"rect",54,"Legend · Tangle",375708526,null],
  [26,"circle",48,"Legend · Orbit",1182735717,null],
  [26,"rect",55,"Legend · Tangle",1867446645,null],
  [26,"circle",48,"Legend · Orbit",1551147183,null],
  [26,"rect",57,"Legend · Tangle",2505351039,null],
  [26,"circle",48,"Legend · Orbit",184547933,null],
  [26,"rect",58,"Legend · Tangle",2013597456,null],
  [26,"rect",59,"Legend · Tangle",1924137716,null],
  [26,"rect",59,"Legend · Tangle",99322665,null],
  [26,"rescue",60,"Legend · Animal Rescue",3533806052,"penguin"],
];

// Tangling ramp: the generator turns this into longer, more bent bodies,
// heads buried in other arrows' exit corridors, and exits that stay closed
// until their blockers are peeled away — so which arrow exits first gets
// genuinely hard to read. The starter chapter stays gentle.
function campaignDifficulty(index) {
  if (index <= 9) return 0.25 + index * 0.008;
  const points = [[10, 0.38], [29, 0.62], [59, 0.85], [84, 0.96], [99, 1]];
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
  ...(animal ? { animal } : {}),
}));

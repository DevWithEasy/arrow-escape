import assert from 'node:assert/strict';
import { recordLevelResult, starsForRun } from '../src/game/progression.js';
import { createDefaultSave } from '../src/game/save.js';

const normalBase = {
  ...createDefaultSave(),
  powerups: { hint: 2, eraser: 3, wand: 3 },
  stars: { 4: 3 },
  bestScores: { 'level-4': 5000, 'endless-9': 9000 },
  endlessBest: 8,
};
const normalCampaign = recordLevelResult(normalBase, {
  mode: 'levels', levelIndex: 4, hearts: 2, score: 1200, rewardHint: 1, relaxed: false,
});
assert.equal(normalCampaign.unlocked, 5);
assert.equal(normalCampaign.lastPlayed, 5);
assert.equal(normalCampaign.stars[4], 3, 'a worse normal replay must not remove a legitimate three-star record');
assert.equal(normalCampaign.bestScores['level-4'], 5000);
assert.equal(normalCampaign.powerups.hint, 3, 'normal milestone clears keep the Hint reward');
assert.equal(normalBase.powerups.hint, 2, 'recording a result must not mutate the previous save');

const relaxedCampaign = recordLevelResult(createDefaultSave(), {
  mode: 'levels', levelIndex: 4, hearts: 3, score: 99999, rewardHint: 1, relaxed: true,
});
assert.equal(relaxedCampaign.unlocked, 5, 'relaxed campaign play remains accessible');
assert.equal(relaxedCampaign.lastPlayed, 5);
assert.equal(relaxedCampaign.stars[4], 1, 'relaxed clears award at most one star');
assert.deepEqual(relaxedCampaign.bestScores, {}, 'relaxed clears do not create best-score records');
assert.deepEqual(relaxedCampaign.powerups, createDefaultSave().powerups, 'relaxed clears do not farm milestone rewards');

const relaxedExisting = recordLevelResult(normalBase, {
  mode: 'levels', levelIndex: 4, hearts: 3, score: 99999, rewardHint: 1, relaxed: true,
});
assert.equal(relaxedExisting.stars[4], 3, 'relaxed results preserve existing stars');
assert.equal(relaxedExisting.bestScores['level-4'], 5000, 'relaxed results preserve existing best scores');
assert.equal(relaxedExisting.powerups.hint, 2, 'relaxed results preserve the existing power-up balance');

const normalEndless = recordLevelResult(normalBase, {
  mode: 'endless', endlessN: 9, score: 12000, relaxed: false,
});
assert.equal(normalEndless.endlessBest, 9);
assert.equal(normalEndless.bestScores['endless-9'], 12000);

const relaxedEndless = recordLevelResult(normalBase, {
  mode: 'endless', endlessN: 20, score: 99999, relaxed: true,
});
assert.equal(relaxedEndless, normalBase, 'relaxed Endless results do not change campaign or Endless records');

// A revived run lost every heart, so it must not beat finishing on one heart.
assert.equal(starsForRun({ hearts: 3 }), 3);
assert.equal(starsForRun({ hearts: 1 }), 1);
assert.equal(starsForRun({ hearts: 2, revived: true }), 1);
assert.equal(starsForRun({ hearts: 3, relaxed: true }), 1);
const revivedClear = recordLevelResult(createDefaultSave(), { levelIndex: 0, hearts: 2, revived: true });
assert.equal(revivedClear.stars[0], 1, 'a revived clear records one star');

console.log('Verified normal, relaxed campaign and relaxed Endless progression rules without save mutation.');

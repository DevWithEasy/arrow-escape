import assert from 'node:assert/strict';
import {
  GIFT_COOLDOWN_MS,
  claimGift,
  formatGiftCooldown,
  getComboMultiplier,
  getGiftStatus,
  getLevelClearReward,
} from '../src/game/economy.js';

const now = 1_800_000_000_000;
const initial = { powerups: { hint: 0, eraser: 0, wand: 0 }, lastGiftAt: 0 };
assert.equal(getGiftStatus(initial, now).available, true);
const claimed = claimGift(initial, now);
assert.equal(claimed.claimed, true);
assert.deepEqual(claimed.save.powerups, { hint: 2, eraser: 1, wand: 1 });
assert.equal(claimed.save.lastGiftAt, now);
assert.deepEqual(initial.powerups, { hint: 0, eraser: 0, wand: 0 }, 'claim must not mutate the old save');
assert.equal(getGiftStatus(claimed.save, now).available, false);
assert.equal(claimGift(claimed.save, now + 1000).claimed, false);
assert.equal(getGiftStatus(claimed.save, now + GIFT_COOLDOWN_MS).available, true);
assert.equal(claimGift(claimed.save, now + GIFT_COOLDOWN_MS).claimed, true);
assert.equal(formatGiftCooldown(GIFT_COOLDOWN_MS), '6h 0m');
assert.equal(formatGiftCooldown(0), 'now');

assert.deepEqual(
  [0, 1, 2, 3, 5, 6, 8, 9, 11, 12, 100].map(getComboMultiplier),
  [1, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5],
);

assert.deepEqual(getLevelClearReward(4), { hint: 1 });
assert.deepEqual(getLevelClearReward(9), { hint: 1 });
assert.deepEqual(getLevelClearReward(0), {});
assert.deepEqual(getLevelClearReward(4, 'endless'), {});
assert.deepEqual(getLevelClearReward(4, 'levels'), { hint: 1 }, 'every fifth clear, including a replay, earns a Hint');
assert.deepEqual(getLevelClearReward(-1), {});

console.log('Verified free-gift cooldown/rewards, combo multipliers, and milestone hints.');

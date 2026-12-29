import assert from 'node:assert/strict';
import { generateLevel } from '../src/game/generator.js';
import { TUTORIAL_LEVELS, TUTORIAL_LEVEL_COUNT } from '../src/game/tutorialLevels.js';
import { createDefaultSave, normalizeSave } from '../src/game/save.js';

assert.equal(TUTORIAL_LEVEL_COUNT, 10);
assert.equal(TUTORIAL_LEVELS.length, TUTORIAL_LEVEL_COUNT);
assert.equal(new Set(TUTORIAL_LEVELS.map(level => level.teaches)).size, TUTORIAL_LEVEL_COUNT);

for (const [index, config] of TUTORIAL_LEVELS.entries()) {
  assert.ok(config.objective && config.coach, `tutorial ${index + 1} needs objective and coaching`);
  assert.equal(config.tutorial, true);
  const level = generateLevel(config);
  assert.equal(level.solvable, true, `tutorial ${index + 1} must be solvable`);
  assert.ok(level.arrows.length >= 1);
  assert.equal(level.eraserRequired, config.allowEraser === true);
  if (config.powerup) {
    assert.ok(createDefaultSave().powerups[config.powerup] >= 1, `tutorial ${index + 1} has a usable ${config.powerup} charge by default`);
  }
}

const rescue = TUTORIAL_LEVELS[7];
assert.equal(generateLevel(rescue).eraserRequired, true, 'the rescue lesson deliberately requires Eraser');
assert.equal(generateLevel({ ...rescue, allowEraser: false }).solvable, false, 'ordinary generator validation must not silently accept the eraser-required board');

const fresh = createDefaultSave();
assert.deepEqual(fresh.tutorial, { completed: false, dismissedStep: null });
assert.equal(normalizeSave({ version: 5, tutorial: { completed: false, dismissedStep: 3 } }).tutorial.dismissedStep, 3);
assert.equal(normalizeSave({ version: 5, tutorial: { dismissedStep: 99 } }).tutorial.dismissedStep, null);
const legacy = normalizeSave({ version: 3, unlocked: 9, stars: { 0: 3 }, coachSeen: true });
assert.equal(legacy.tutorial.completed, true, 'legacy players should not be forced into the tutorial again');
assert.equal(legacy.stars[0], 3, 'tutorial migration preserves existing stars');
assert.equal(legacy.unlocked, 9, 'tutorial migration preserves unlocks');
assert.equal(normalizeSave({ version: 5, tutorial: { completed: false, dismissedStep: null } }).tutorial.completed, false);

// Save v5 adds independent music/SFX volumes; v4 saves must migrate cleanly.
assert.equal(fresh.musicVolume, 0.35, 'fresh saves ship the documented music default');
assert.equal(fresh.sfxVolume, 0.7, 'fresh saves ship the documented SFX default');
const migrated = normalizeSave({ version: 4, unlocked: 9, stars: { 0: 3 }, coachSeen: true });
assert.equal(migrated.musicVolume, 0.35, 'v4 saves migrate to the music default');
assert.equal(migrated.sfxVolume, 0.7, 'v4 saves migrate to the SFX default');
assert.equal(normalizeSave({ version: 5, musicVolume: 0.2, sfxVolume: 0.9 }).musicVolume, 0.2);
assert.equal(normalizeSave({ version: 5, musicVolume: 5, sfxVolume: -1 }).musicVolume, 1, 'out-of-range music volume clamps to 1');
assert.equal(normalizeSave({ version: 5, musicVolume: 5, sfxVolume: -1 }).sfxVolume, 0, 'out-of-range SFX volume clamps to 0');
assert.equal(normalizeSave({ version: 5, musicVolume: 'loud' }).musicVolume, 0.35, 'corrupt volume falls back to the default');

console.log('Verified ten handcrafted tutorial lessons, eraser-aware rescue validation and save-v5 tutorial + volume migration.');

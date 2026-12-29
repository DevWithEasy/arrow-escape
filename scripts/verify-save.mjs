import assert from 'node:assert/strict';
import {
  createDefaultSave,
  loadSave,
  migrateSave,
  normalizeSave,
  persistSave,
} from '../src/game/save.js';
import { SAVE_KEY, SAVE_VERSION } from '../src/game/constants.js';
import { LEVELS } from '../src/game/generator.js';

function storageWith(initialValue) {
  let value = initialValue;
  return {
    getItem(key) {
      assert.equal(key, SAVE_KEY);
      return value;
    },
    setItem(key, next) {
      assert.equal(key, SAVE_KEY);
      value = next;
    },
  };
}

const fresh = createDefaultSave(false);
assert.equal(fresh.version, SAVE_VERSION);
assert.equal(fresh.sound, false);
assert.equal(fresh.haptics, true);
assert.equal(fresh.highContrast, false);
assert.equal(fresh.relaxed, false);
assert.equal(fresh.coachSeen, false);
assert.deepEqual(fresh.tutorial, { completed: false, dismissedStep: null });
assert.deepEqual(fresh.powerups, { hint: 5, eraser: 3, wand: 3 });
assert.notEqual(fresh.powerups, createDefaultSave().powerups, 'default saves must not share powerup objects');

assert.deepEqual(loadSave(storageWith(null)), createDefaultSave());
assert.deepEqual(loadSave(storageWith('{bad json')), createDefaultSave());
assert.deepEqual(loadSave(storageWith('null')), createDefaultSave());
assert.deepEqual(loadSave(storageWith('[]')), createDefaultSave());
assert.deepEqual(loadSave(null), createDefaultSave(), 'SSR without storage should use a fresh save');

const migrated = normalizeSave({
  unlocked: LEVELS.length + 20,
  lastPlayed: -10,
  stars: { 0: 9, 1: -2, 2: 'bad', 3: '2' },
  powerups: { hint: -4, eraser: '3.9', wand: 'invalid' },
  sound: false,
  haptics: false,
  highContrast: true,
  relaxed: true,
  coachSeen: true,
  endlessBest: 4.8,
  bestScores: { 'level-0': 120.9, 'level-1': -1, 'level-2': 'bad' },
  lastGiftAt: 123.8,
}, LEVELS.length);
assert.equal(migrated.version, SAVE_VERSION);
assert.equal(migrated.unlocked, LEVELS.length - 1);
assert.equal(migrated.lastPlayed, 0);
assert.deepEqual(migrated.stars, { 0: 3, 3: 2 });
assert.deepEqual(migrated.powerups, { hint: 0, eraser: 3, wand: 3 });
assert.equal(migrated.sound, false);
assert.equal(migrated.haptics, false);
assert.equal(migrated.highContrast, true);
assert.equal(migrated.relaxed, true);
assert.equal(migrated.coachSeen, true);
assert.equal(migrated.tutorial.completed, true, 'legacy coachSeen should skip forced tutorial replay');
assert.equal(migrated.tutorial.dismissedStep, null);
assert.equal(migrated.endlessBest, 4);
assert.deepEqual(migrated.bestScores, { 'level-0': 120 });
assert.equal(migrated.lastGiftAt, 123);

const legacy = migrateSave({ version: 1, unlocked: 4, sound: false });
assert.equal(legacy.version, SAVE_VERSION);
assert.equal(legacy.unlocked, 4);
assert.equal(legacy.sound, false);
assert.deepEqual(migrateSave(null), createDefaultSave());
const future = normalizeSave({ version: SAVE_VERSION + 1, unlocked: 8, futureField: 'keep' });
assert.equal(future.version, SAVE_VERSION + 1);
assert.equal(future.unlocked, 8);
assert.equal(future.futureField, 'keep', 'future save fields must survive migration');

const storage = storageWith(null);
const saved = { ...fresh, unlocked: 7, sound: false };
assert.equal(persistSave(saved, storage), true);
assert.deepEqual(loadSave(storage), saved);
assert.equal(persistSave(saved, null), false, 'persistence should fail safely without storage');
assert.equal(persistSave(saved, { setItem() { throw new Error('blocked'); } }), false);

console.log('Verified save defaults, preferences, validation, migration, and persistence.');

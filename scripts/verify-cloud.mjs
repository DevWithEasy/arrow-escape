import assert from 'node:assert/strict';
import {
  MAX_REMOTE_BYTES,
  cloudConfigured,
  configureCloud,
  deleteCloudData,
  downloadSave,
  exportSave,
  importSave,
  mergeSaves,
  resolveConflict,
  transferGuestSave,
  uploadSave,
  validateRemoteSave,
} from '../src/game/cloud.js';
import { createDefaultSave, normalizeSave } from '../src/game/save.js';
import { LEVELS } from '../src/game/levelConfigs.js';
import { SAVE_VERSION } from '../src/game/constants.js';

/**
 * Optional cloud save verification.
 *
 * The exit criterion for this half of the phase is that a sync conflict cannot
 * cost the player progress. That is checked here as a property, not a scenario:
 * for a spread of save pairs, the merged result must dominate both inputs on
 * every progress field.
 */

assert.equal(SAVE_VERSION, 7);

const withProgress = (over = {}) => ({
  ...createDefaultSave(),
  unlocked: 30,
  lastPlayed: 29,
  stars: { 0: 3, 1: 2, 5: 1 },
  bestScores: { 'level-0': 900, 'endless-3': 1200 },
  endlessBest: 3,
  powerups: { hint: 4, eraser: 2, wand: 1 },
  tutorial: { completed: true, dismissedStep: 9 },
  daily: { lastDate: '2026-12-28', streak: 4, bestScore: 800, history: { '2026-12-28': { score: 800, stars: 3, moves: 20, cleared: true } } },
  achievements: { unlocked: ['firstClear', 'perfect'], counters: { clears: 4, perfectClears: 1 } },
  ...over,
});

// ------------------------------------------------------------------- merging

const local = withProgress();
const remote = withProgress({
  unlocked: 55,
  lastPlayed: 54,
  stars: { 0: 3, 1: 3, 20: 2, 54: 1 },
  bestScores: { 'level-0': 1200, 'endless-9': 2000 },
  endlessBest: 9,
  powerups: { hint: 1, eraser: 7, wand: 0 },
  daily: { lastDate: '2026-12-30', streak: 6, bestScore: 1500, history: { '2026-12-29': { score: 1400, stars: 2, moves: 30, cleared: true } } },
  achievements: { unlocked: ['firstClear', 'tenClears'], counters: { clears: 12, maxCombo: 5 } },
});

const merged = mergeSaves(local, remote);

// Every progress field dominates both inputs.
assert.equal(merged.unlocked, 55, 'the furthest unlock wins');
assert.equal(merged.lastPlayed, 54);
assert.equal(merged.endlessBest, 9);
assert.equal(merged.stars[0], 3);
assert.equal(merged.stars[1], 3, 'the higher star count wins');
assert.equal(merged.stars[5], 1, 'a level only the local save cleared is kept');
assert.equal(merged.stars[20], 2);
assert.equal(merged.stars[54], 1);
assert.equal(merged.bestScores['level-0'], 1200);
assert.equal(merged.bestScores['endless-3'], 1200);
assert.equal(merged.bestScores['endless-9'], 2000);
// Power-ups are never removed: a merge must not confiscate stock.
assert.equal(merged.powerups.hint, 4);
assert.equal(merged.powerups.eraser, 7);
assert.equal(merged.powerups.wand, 1);
assert.equal(merged.tutorial.completed, true);
assert.equal(merged.tutorial.dismissedStep, 9);
assert.equal(merged.daily.streak, 6);
assert.equal(merged.daily.bestScore, 1500);
assert.equal(merged.daily.lastDate, '2026-12-30');
assert.equal(merged.daily.history['2026-12-28'].score, 800, 'local-only daily history survives');
assert.equal(merged.daily.history['2026-12-29'].score, 1400);
assert.deepEqual(merged.achievements.unlocked.sort(), ['firstClear', 'perfect', 'tenClears']);
assert.equal(merged.achievements.counters.clears, 12);
assert.equal(merged.achievements.counters.perfectClears, 1);
assert.equal(merged.achievements.counters.maxCombo, 5);

// The inputs are untouched.
assert.equal(local.unlocked, 30);
assert.equal(remote.unlocked, 55);

// Merging is commutative and idempotent.
const swapped = mergeSaves(remote, local);
assert.equal(swapped.unlocked, merged.unlocked);
assert.deepEqual(swapped.stars, merged.stars);
assert.deepEqual(swapped.powerups, merged.powerups);
assert.deepEqual(mergeSaves(merged, merged), merged, 'merging a save with itself is a no-op');

// A stale local save (clock skew, restored old phone) cannot delete remote progress.
const stale = createDefaultSave();
stale.unlocked = 2;
stale.stars = { 0: 1 };
const staleMerged = mergeSaves(stale, remote);
assert.equal(staleMerged.unlocked, 55, 'an old local save must adopt the remote progress');
assert.equal(staleMerged.stars[54], 1);

// An empty remote must not wipe a full local save.
const emptyMerged = mergeSaves(local, createDefaultSave());
assert.equal(emptyMerged.unlocked, 30);
assert.deepEqual(emptyMerged.stars, local.stars);

// Preferences are device-local: the local device wins.
const prefLocal = withProgress({ sound: false, monochrome: false, locale: 'bn', relaxed: true, highContrast: true, musicVolume: 0.9 });
const prefRemote = withProgress({ sound: true, monochrome: true, locale: 'en', relaxed: false, highContrast: false, musicVolume: 0.1 });
const prefMerged = mergeSaves(prefLocal, prefRemote);
assert.equal(prefMerged.sound, false);
assert.equal(prefMerged.monochrome, false);
assert.equal(prefMerged.locale, 'bn');
assert.equal(prefMerged.relaxed, true);
assert.equal(prefMerged.highContrast, true);
assert.equal(prefMerged.musicVolume, 0.9);

// Consent is the intersection: a revoke anywhere propagates.
const consentA = { ...createDefaultSave(), consent: { analytics: true, crash: true, cloud: true } };
const consentB = { ...createDefaultSave(), consent: { analytics: true, crash: false, cloud: false } };
assert.deepEqual(mergeSaves(consentA, consentB).consent, { analytics: true, crash: false, cloud: false });
assert.deepEqual(mergeSaves(consentA, createDefaultSave()).consent,
  { analytics: false, crash: false, cloud: false }, 'a device that has not consented must not re-enable tracking');

// Corrupt counters and history are scrubbed rather than merged in.
const dirty = withProgress({
  daily: { lastDate: 'not-a-date', streak: 'x', bestScore: -5, history: { 'bad-date': { score: 1 }, '2026-12-28': { score: 10 } } },
  achievements: { unlocked: ['firstClear', 'firstClear', 'bad id!'], counters: { clears: 'x' } },
});
const dirtyMerged = mergeSaves(dirty, createDefaultSave());
assert.equal(dirtyMerged.daily.lastDate, null);
assert.equal(dirtyMerged.daily.streak, 0);
assert.equal(dirtyMerged.daily.bestScore, 0);
assert.deepEqual(Object.keys(dirtyMerged.daily.history), ['2026-12-28']);
assert.deepEqual(dirtyMerged.achievements.unlocked, ['firstClear']);

// Out-of-range progress is clamped to the real campaign.
const oversized = withProgress({ unlocked: 99999, lastPlayed: 99999, stars: { 99999: 3 } });
const clamped = mergeSaves(oversized, createDefaultSave());
// `unlocked` is a zero-based level index, so the last level is the ceiling.
assert.equal(clamped.unlocked, LEVELS.length - 1);
assert.equal(clamped.lastPlayed, LEVELS.length - 1);

// ------------------------------------------------------- conflict resolution

const freshLocal = createDefaultSave();
assert.equal(resolveConflict(freshLocal, createDefaultSave()).action, 'none', 'two empty saves need no sync');

const adopt = resolveConflict(createDefaultSave(), remote);
assert.equal(adopt.action, 'adopt-remote', 'an empty local save adopts the remote');
assert.equal(adopt.merged.unlocked, 55);

const push = resolveConflict(local, createDefaultSave());
assert.equal(push.action, 'push-local', 'an empty remote is filled from local');
assert.equal(push.merged.unlocked, 30);

const both = resolveConflict(local, remote);
assert.equal(both.action, 'merge');
assert.equal(both.merged.unlocked, 55);

const same = resolveConflict(local, local);
assert.equal(same.action, 'none', 'an identical remote needs no upload');

// A rejected remote is never adopted.
const rejected = resolveConflict(local, { garbage: true }, { remoteOk: false });
assert.equal(rejected.action, 'push-local');
assert.equal(rejected.merged.unlocked, 30);

// --------------------------------------------------------- server validation

assert.equal(validateRemoteSave(null).ok, false);
assert.equal(validateRemoteSave(null).reason, 'empty');
assert.equal(validateRemoteSave([]).ok, false);
assert.equal(validateRemoteSave([]).reason, 'not-an-object');
assert.equal(validateRemoteSave('nope').ok, false);
assert.equal(validateRemoteSave(42).ok, false);
assert.equal(validateRemoteSave({ version: 0 }).reason, 'bad-version');
assert.equal(validateRemoteSave({ version: 'x' }).reason, 'bad-version');
assert.equal(validateRemoteSave({ version: SAVE_VERSION + 1 }).reason, 'version-too-new');
assert.equal(validateRemoteSave({ version: 1, stars: 'nope' }).reason, 'bad-stars');

const oversizedPayload = { version: SAVE_VERSION, blob: 'x'.repeat(MAX_REMOTE_BYTES + 10) };
assert.equal(validateRemoteSave(oversizedPayload).reason, 'too-large');

const good = validateRemoteSave({ ...remote, version: SAVE_VERSION });
assert.equal(good.ok, true);
assert.equal(good.save.unlocked, 55);
// Validation normalises, so a valid payload is safe to store.
assert.deepEqual(good.save.consent, { analytics: false, crash: false, cloud: false });

// A circular payload cannot be serialised and is refused, not crashed on.
const circular = { version: SAVE_VERSION };
circular.self = circular;
assert.equal(validateRemoteSave(circular).ok, false);

// ------------------------------------------------------------------- export

const envelope = exportSave(local);
const parsed = JSON.parse(envelope);
assert.equal(parsed.format, 'arrow-escape-save');
assert.equal(parsed.formatVersion, 1);
assert.ok(parsed.exportedAt);
assert.equal(parsed.save.unlocked, 30);

const roundTrip = importSave(envelope);
assert.equal(roundTrip.ok, true);
assert.equal(roundTrip.save.unlocked, 30);
assert.deepEqual(roundTrip.save.stars, local.stars);
assert.deepEqual(roundTrip.save.achievements, local.achievements);

// A bare save (no envelope) is also accepted.
assert.equal(importSave(JSON.stringify(local)).ok, true);
assert.equal(importSave('not json').ok, false);
assert.equal(importSave('not json').reason, 'unparseable');
assert.equal(importSave('').ok, false);
assert.equal(importSave(null).ok, false);
assert.equal(importSave(JSON.stringify({ version: SAVE_VERSION + 5 })).reason, 'version-too-new');

// ------------------------------------------------------------------ backend

// No backend configured: every operation degrades to a no-op.
configureCloud({});
assert.equal(cloudConfigured(), false);
const cloudSave = { ...createDefaultSave(), consent: { analytics: false, crash: false, cloud: true } };
assert.equal(await uploadSave(cloudSave), false);
const offlineDownload = await downloadSave(cloudSave);
assert.equal(offlineDownload.action, 'none');
assert.equal(offlineDownload.save.unlocked, 0);
assert.equal(await deleteCloudData(cloudSave), false);

// Consent is still required even with a backend configured.
let uploads = 0;
let downloads = 0;
configureCloud({
  upload: async () => { uploads += 1; },
  download: async () => { downloads += 1; return { version: SAVE_VERSION, unlocked: 99 }; },
  remove: async () => true,
});
assert.equal(cloudConfigured(), true);

const noConsent = createDefaultSave();
assert.equal(await uploadSave(noConsent), false);
assert.equal(uploads, 0, 'no consent, no upload');
assert.equal(await downloadSave(noConsent).then(r => r.action), 'none');
assert.equal(downloads, 0, 'no consent, no download');

// With consent the round trip works and reconciles.
assert.equal(await uploadSave(cloudSave), true);
assert.equal(uploads, 1);

const remoteSave = withProgress({ unlocked: 70, lastPlayed: 69, stars: { 69: 3 }, version: SAVE_VERSION });
let stored = remoteSave;
configureCloud({
  upload: async payload => { uploads += 1; stored = payload; },
  download: async () => stored,
  remove: async () => { stored = null; },
});

const localBehind = withProgress({ unlocked: 10, lastPlayed: 9, stars: { 0: 2 }, consent: { analytics: false, crash: false, cloud: true } });
const synced = await downloadSave(localBehind);
assert.equal(synced.action, 'merge');
assert.equal(synced.save.unlocked, 70, 'the merged save adopts the remote progress');
assert.equal(synced.save.stars[0], 2, 'local-only stars are preserved');
assert.equal(synced.save.stars[69], 3);
assert.equal(stored.unlocked, 70, 'the merge is pushed back');

// A download failure leaves the local save exactly as it was.
configureCloud({
  upload: async () => { throw new Error('offline'); },
  download: async () => { throw new Error('offline'); },
  remove: async () => { throw new Error('offline'); },
});
const beforeFailure = JSON.stringify(localBehind);
const failed = await downloadSave(localBehind);
assert.equal(failed.action, 'offline');
assert.equal(failed.save.unlocked, 10);
assert.equal(JSON.stringify(failed.save), beforeFailure, 'a failed sync must not mutate the local save');

// An invalid remote is refused and the local save is kept.
configureCloud({
  upload: async () => {},
  download: async () => ({ version: SAVE_VERSION + 9 }),
  remove: async () => true,
});
const invalid = await downloadSave(localBehind);
assert.equal(invalid.action, 'rejected');
assert.equal(invalid.reason, 'version-too-new');
assert.equal(invalid.save.unlocked, 10);

// Guest transfer grants cloud consent and uploads without deleting anything.
let transferred = null;
configureCloud({
  upload: async payload => { transferred = payload; },
  download: async () => null,
  remove: async () => true,
});
const guest = withProgress({ unlocked: 12 });
const transfer = await transferGuestSave(guest);
assert.equal(transfer.uploaded, true);
assert.equal(transfer.save.consent.cloud, true, 'transferring a guest save opts into the backup');
assert.equal(guest.consent.cloud, false, 'the guest save itself is not mutated');
assert.equal(transferred.unlocked, 12, 'the guest progress is uploaded');
assert.equal(transferred.consent.cloud, true);

// Deleting the cloud record leaves local progress alone.
assert.equal(await deleteCloudData(localBehind), true);
assert.equal(localBehind.unlocked, 10, 'deleting a backup must not delete the local game');

configureCloud({});

console.log('Verified monotonic save merging, conflict resolution, remote validation, export/import and consent-gated cloud sync.');

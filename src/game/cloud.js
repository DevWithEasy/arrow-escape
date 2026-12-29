import { normalizeSave } from './save.js';
import { LEVELS } from './levelConfigs.js';
import { SAVE_VERSION } from './constants.js';
import { hasConsent, normaliseConsent } from './consent.js';
import { isValidDateString } from './daily.js';

/**
 * Optional cloud save.
 *
 * The game is guest-first: nothing here is required to play, and with no
 * backend configured every function degrades to a local no-op. The module
 * exists so that a player who *chooses* to back up progress gets a sync that
 * cannot destroy it.
 *
 * --- Conflict resolution ----------------------------------------------------
 * The rule is **monotonic merge**: every progress field resolves to the value
 * that represents the most progress, never the newest timestamp. A clock skew,
 * a restore from an old phone, or a save that was edited by hand can therefore
 * never delete a level the player already cleared.
 *
 *   unlocked, lastPlayed, endlessBest, lastGiftAt   -> max
 *   stars, bestScores, daily history, achievements  -> per-key max / union
 *   powerups                                        -> max (never remove stock)
 *   daily streak / best score                       -> max
 *
 * Preferences (sound, volumes, monochrome, locale, relaxed, contrast) are
 * device-local: the device in front of the player wins, because a phone and a
 * desktop legitimately want different settings.
 *
 * Consent is the **intersection** of both sides. A purpose is granted only when
 * both saves grant it, so a revoke on any device propagates and a freshly
 * installed device never silently re-enables tracking the player switched off.
 */

// ------------------------------------------------------------------- helpers

function objectOrEmpty(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
}

function int(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.max(0, Math.floor(n)) : fallback;
}

function maxOf(a, b) {
  return Math.max(int(a), int(b));
}

/** Per-key max of two numeric maps (stars, best scores, counters). */
function mergeMaxMaps(a, b) {
  const out = {};
  for (const key of new Set([...Object.keys(objectOrEmpty(a)), ...Object.keys(objectOrEmpty(b))])) {
    out[key] = Math.max(int(a?.[key]), int(b?.[key]));
  }
  return out;
}

function mergeDaily(a, b) {
  const left = objectOrEmpty(a);
  const right = objectOrEmpty(b);
  const history = {};
  for (const date of new Set([
    ...Object.keys(objectOrEmpty(left.history)),
    ...Object.keys(objectOrEmpty(right.history)),
  ])) {
    if (!isValidDateString(date)) continue;
    const l = objectOrEmpty(left.history?.[date]);
    const r = objectOrEmpty(right.history?.[date]);
    history[date] = {
      score: Math.max(int(l.score), int(r.score)),
      stars: Math.min(3, Math.max(int(l.stars), int(r.stars))),
      moves: Math.max(int(l.moves), int(r.moves)),
      cleared: l.cleared === true || r.cleared === true,
    };
  }
  const lastDate = [left.lastDate, right.lastDate].filter(isValidDateString).sort().pop() || null;
  return {
    lastDate,
    streak: Math.max(int(left.streak), int(right.streak)),
    bestScore: Math.max(int(left.bestScore), int(right.bestScore)),
    history,
  };
}

function mergeAchievements(a, b) {
  const left = objectOrEmpty(a);
  const right = objectOrEmpty(b);
  const unlocked = [...new Set([
    ...(Array.isArray(left.unlocked) ? left.unlocked : []),
    ...(Array.isArray(right.unlocked) ? right.unlocked : []),
  ])].filter(id => typeof id === 'string' && /^[a-zA-Z0-9_]+$/.test(id));
  return { unlocked, counters: mergeMaxMaps(left.counters, right.counters) };
}

/**
 * Merge two saves so that no progress present in either is lost.
 * `local` wins for device preferences; progress is a monotonic union.
 */
export function mergeSaves(local, remote) {
  const a = normalizeSave(local);
  const b = normalizeSave(remote);
  const consentA = normaliseConsent(a.consent);
  const consentB = normaliseConsent(b.consent);
  const consent = {};
  for (const purpose of Object.keys(consentA)) consent[purpose] = consentA[purpose] && consentB[purpose];

  return {
    ...a,
    version: Math.max(int(a.version), int(b.version)),
    // `unlocked` is a zero-based level index, so the campaign's last level is
    // the ceiling (the same clamp normalizeSave applies).
    unlocked: Math.min(LEVELS.length - 1, maxOf(a.unlocked, b.unlocked)),
    lastPlayed: Math.min(LEVELS.length - 1, maxOf(a.lastPlayed, b.lastPlayed)),
    stars: mergeMaxMaps(a.stars, b.stars),
    bestScores: mergeMaxMaps(a.bestScores, b.bestScores),
    endlessBest: maxOf(a.endlessBest, b.endlessBest),
    lastGiftAt: maxOf(a.lastGiftAt, b.lastGiftAt),
    powerups: {
      hint: maxOf(a.powerups?.hint, b.powerups?.hint),
      eraser: maxOf(a.powerups?.eraser, b.powerups?.eraser),
      wand: maxOf(a.powerups?.wand, b.powerups?.wand),
    },
    tutorial: {
      completed: a.tutorial?.completed === true || b.tutorial?.completed === true,
      dismissedStep: maxOf(a.tutorial?.dismissedStep, b.tutorial?.dismissedStep),
    },
    daily: mergeDaily(a.daily, b.daily),
    achievements: mergeAchievements(a.achievements, b.achievements),
    // Device-local preferences: the machine in front of the player wins.
    consent,
    coachSeen: a.coachSeen === true || b.coachSeen === true,
  };
}

// ------------------------------------------------------------- server contract

/** Maximum accepted remote payload size, in bytes of JSON. */
export const MAX_REMOTE_BYTES = 256 * 1024;

/**
 * Validate a payload that claims to be a save from the backend.
 *
 * This mirrors the checks a server should also perform; the client validates
 * again because a restored backup can come from anywhere.
 */
export function validateRemoteSave(payload) {
  if (payload === null || payload === undefined) {
    return { ok: false, reason: 'empty', save: null };
  }
  if (typeof payload !== 'object' || Array.isArray(payload)) {
    return { ok: false, reason: 'not-an-object', save: null };
  }
  let serialised;
  try {
    serialised = JSON.stringify(payload);
  } catch {
    return { ok: false, reason: 'unserialisable', save: null };
  }
  if (serialised.length > MAX_REMOTE_BYTES) {
    return { ok: false, reason: 'too-large', save: null };
  }
  if (!Number.isInteger(payload.version) || payload.version < 1) {
    return { ok: false, reason: 'bad-version', save: null };
  }
  // A save from a newer build is refused rather than half-understood: the
  // normaliser would silently drop fields it does not know about.
  if (payload.version > SAVE_VERSION) {
    return { ok: false, reason: 'version-too-new', save: null };
  }
  if (payload.stars !== undefined && objectOrEmpty(payload.stars) !== payload.stars) {
    return { ok: false, reason: 'bad-stars', save: null };
  }
  return { ok: true, reason: 'ok', save: normalizeSave(payload) };
}

/**
 * Decide what to do with a local save and a remote save.
 *
 * `action` is one of:
 *   'none'        - nothing to do (no remote, or identical after normalisation)
 *   'merge'       - both sides have progress; the merged save must be uploaded
 *   'adopt-remote'- the local save has no progress worth keeping
 *   'push-local'  - the remote is empty or invalid
 */
export function resolveConflict(local, remote, { remoteOk = true } = {}) {
  const a = normalizeSave(local);
  const b = normalizeSave(remote);
  const localProgress = a.unlocked + Object.keys(a.stars || {}).length + a.endlessBest;
  const remoteProgress = b.unlocked + Object.keys(b.stars || {}).length + b.endlessBest;

  if (!remoteOk) return { action: 'push-local', merged: a };
  if (remoteProgress === 0 && localProgress === 0) return { action: 'none', merged: a };
  if (localProgress === 0 && remoteProgress > 0) return { action: 'adopt-remote', merged: b };
  if (remoteProgress === 0 && localProgress > 0) return { action: 'push-local', merged: a };

  const merged = mergeSaves(a, b);
  const identical = JSON.stringify(merged) === JSON.stringify(a);
  return { action: identical ? 'none' : 'merge', merged };
}

// ------------------------------------------------------------------- backend

let backend = null;

/** Point the module at a backend. Passing null disables sync entirely. */
export function configureCloud({ upload = null, download = null, remove = null, account = null } = {}) {
  backend = {
    upload: typeof upload === 'function' ? upload : null,
    download: typeof download === 'function' ? download : null,
    remove: typeof remove === 'function' ? remove : null,
    account: typeof account === 'function' ? account : null,
  };
}

export function cloudConfigured() {
  return Boolean(backend && backend.upload && backend.download);
}

/**
 * Upload a save. No-op without `cloud` consent or a backend.
 * Resolves to true when a save was actually sent.
 */
export async function uploadSave(save) {
  if (!hasConsent(save, 'cloud')) return false;
  if (!cloudConfigured()) return false;
  try {
    await backend.upload(normalizeSave(save));
    return true;
  } catch {
    return false;
  }
}

/**
 * Download and reconcile the remote save. Returns the save to keep, which is
 * always the merged result, so a failed download leaves the local save intact.
 */
export async function downloadSave(save) {
  const local = normalizeSave(save);
  if (!hasConsent(local, 'cloud')) return { save: local, action: 'none' };
  if (!cloudConfigured()) return { save: local, action: 'none' };
  let raw = null;
  try {
    raw = await backend.download();
  } catch {
    return { save: local, action: 'offline' };
  }
  const validation = validateRemoteSave(raw);
  if (!validation.ok) {
    return { save: local, action: 'rejected', reason: validation.reason };
  }
  const { action, merged } = resolveConflict(local, validation.save, { remoteOk: true });
  if (action === 'merge') {
    try { await backend.upload(merged); } catch { /* the merge is still local-safe */ }
  }
  return { save: merged, action };
}

/**
 * Move a guest's local progress onto a cloud account.
 * The guest save is uploaded as-is; nothing is deleted locally, so a failed
 * transfer cannot lose the guest's progress.
 */
export async function transferGuestSave(save) {
  const local = normalizeSave(save);
  const granted = { ...local, consent: { ...normaliseConsent(local.consent), cloud: true } };
  const uploaded = await uploadSave(granted);
  return { uploaded, save: granted };
}

/** Export the save as a portable JSON envelope. Always available. */
export function exportSave(save) {
  return JSON.stringify({
    format: 'arrow-escape-save',
    formatVersion: 1,
    exportedAt: new Date().toISOString(),
    save: normalizeSave(save),
  }, null, 2);
}

/**
 * Import an exported envelope. Rejects anything that is not a well-formed save
 * rather than partially applying it.
 */
export function importSave(text) {
  let parsed;
  try {
    parsed = JSON.parse(typeof text === 'string' ? text : '');
  } catch {
    return { ok: false, reason: 'unparseable', save: null };
  }
  const candidate = parsed && typeof parsed === 'object' && parsed.format === 'arrow-escape-save'
    ? parsed.save
    : parsed;
  const validation = validateRemoteSave(candidate);
  return validation.ok
    ? { ok: true, reason: 'ok', save: validation.save }
    : { ok: false, reason: validation.reason, save: null };
}

/**
 * Delete the cloud record for this account. Local progress is left untouched -
 * deleting a backup must never delete the game the player is holding.
 */
export async function deleteCloudData(save) {
  if (!cloudConfigured() || !backend.remove) return false;
  try {
    await backend.remove();
    return true;
  } catch {
    return false;
  }
}

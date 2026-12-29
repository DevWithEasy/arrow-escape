/**
 * Consent.
 *
 * Everything optional in this app is **opt-in**. A fresh save grants nothing,
 * so a player who never opens Settings produces no telemetry, no crash report
 * and no cloud record at all.
 *
 * Three independent purposes, each toggled separately:
 *
 *   analytics  - coarse, aggregated gameplay events (see `analytics.js`).
 *   crash      - anonymised error reports when the Error Boundary trips.
 *   cloud      - optional save backup/restore through a configured backend.
 *
 * Consent is stored on the save, which means it is local, portable and
 * exportable. Revoking a purpose stops new collection immediately; it does not
 * retroactively delete anything already sent, which is why the retention period
 * in `PRIVACY.md` is short and the payloads are deliberately thin.
 */

/** The purposes a player can grant or revoke independently. */
export const PURPOSES = Object.freeze(['analytics', 'crash', 'cloud']);

/** A fresh save grants nothing. */
export const DEFAULT_CONSENT = Object.freeze({
  analytics: false,
  crash: false,
  cloud: false,
});

/**
 * Coerce arbitrary stored data into a valid consent object.
 * Anything that is not literally `true` is treated as withheld - an unknown or
 * malformed value must never be read as permission.
 */
export function normaliseConsent(value) {
  const source = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  const out = {};
  for (const purpose of PURPOSES) out[purpose] = source[purpose] === true;
  return out;
}

/** True only when the player has explicitly granted this purpose. */
export function hasConsent(save, purpose) {
  if (!PURPOSES.includes(purpose)) return false;
  return normaliseConsent(save?.consent)[purpose] === true;
}

/**
 * Grant or revoke one purpose. Returns a new save; never mutates the input.
 * Revoking is immediate and does not wait for a flush.
 */
export function setConsent(save, purpose, granted) {
  if (!PURPOSES.includes(purpose)) return save;
  const next = normaliseConsent(save?.consent);
  next[purpose] = granted === true;
  return { ...save, consent: next };
}

/** Every purpose currently granted, for the settings summary. */
export function grantedPurposes(save) {
  const consent = normaliseConsent(save?.consent);
  return PURPOSES.filter(purpose => consent[purpose]);
}

/**
 * The data inventory, in code.
 *
 * `PRIVACY.md` is the human-readable policy; this is the machine-checkable
 * version the test suite asserts against, so the policy cannot drift away from
 * what the code actually collects.
 */
export const DATA_INVENTORY = Object.freeze({
  /** Never collected, under any purpose. */
  never: Object.freeze([
    'name', 'email address', 'phone number', 'postal address',
    'precise location', 'approximate location',
    'advertising identifier', 'device serial number', 'ip address',
    'contacts', 'photos', 'microphone', 'camera',
  ]),
  /** Collected only when `analytics` is granted. */
  analytics: Object.freeze([
    'level index', 'game mode', 'stars earned', 'move count bucket',
    'hearts remaining', 'power-ups used', 'duration bucket', 'locale',
  ]),
  /** Collected only when `crash` is granted. */
  crash: Object.freeze([
    'error message', 'function names from the stack', 'component name',
    'browser language', 'app version',
  ]),
  /** Collected only when `cloud` is granted. */
  cloud: Object.freeze([
    'the local save object', 'an account identifier chosen by the provider',
  ]),
});

/** Purposes whose payloads must never contain free-form user text. */
export const FREE_TEXT_FORBIDDEN = Object.freeze(['analytics', 'crash']);

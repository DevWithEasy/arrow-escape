import { hasConsent } from './consent.js';

/**
 * Privacy-friendly analytics.
 *
 * The design constraint is that this module must be able to answer product
 * questions without ever identifying a person or a device:
 *
 *   - **Allowlisted schema.** An event is a known name plus a known set of
 *     props. Anything else is dropped at the boundary, so a future caller
 *     cannot accidentally ship a player name or a device id.
 *   - **No free text.** Every prop is a number, a small enum, or a coarse
 *     bucket. There is no prop that carries a string a player could type.
 *   - **Buckets, not measurements.** Durations and move counts are bucketed,
 *     which is enough to spot a difficulty cliff and not enough to fingerprint
 *     a session.
 *   - **Opt-in and local.** Nothing is queued without `analytics` consent, and
 *     nothing leaves the device without a configured transport.
 *
 * The queue is deliberately small and volatile: if it is never flushed it is
 * discarded, and it is capped so a long offline session cannot grow the save.
 */

const QUEUE_KEY = 'arrow-escape-analytics-v1';
const MAX_QUEUE = 200;

/**
 * Event catalogue.
 *
 * `props` lists the only keys that may appear on that event. `level` is always
 * the zero-based campaign index (or the Endless round), never a name.
 */
export const EVENT_SCHEMA = Object.freeze({
  session_start: Object.freeze({ props: ['locale'] }),
  session_end: Object.freeze({ props: ['durationBucket'] }),

  tutorial_start: Object.freeze({ props: [] }),
  tutorial_step: Object.freeze({ props: ['step'] }),
  tutorial_complete: Object.freeze({ props: ['durationBucket'] }),

  level_start: Object.freeze({ props: ['level', 'mode'] }),
  level_clear: Object.freeze({
    props: ['level', 'mode', 'stars', 'movesBucket', 'hearts', 'powerupsUsed', 'durationBucket'],
  }),
  level_fail: Object.freeze({ props: ['level', 'mode', 'hearts', 'durationBucket'] }),

  powerup_use: Object.freeze({ props: ['powerup', 'level'] }),

  daily_start: Object.freeze({ props: [] }),
  daily_clear: Object.freeze({ props: ['stars', 'movesBucket', 'durationBucket'] }),

  achievement_unlocked: Object.freeze({ props: ['achievement'] }),
  language_changed: Object.freeze({ props: ['locale'] }),
});

/** Event names, for tests and for the settings summary. */
export const EVENT_NAMES = Object.freeze(Object.keys(EVENT_SCHEMA));

/** Allowed values for the enum props. */
export const ENUM_VALUES = Object.freeze({
  mode: ['levels', 'endless', 'daily'],
  powerup: ['hint', 'eraser', 'wand', 'guide'],
  locale: ['en', 'bn'],
});

/** Achievement ids that may appear in an analytics payload. */
export const ACHIEVEMENT_IDS = Object.freeze([
  'firstClear', 'tenClears', 'tutorialDone', 'perfect', 'combo5',
  'noPower', 'dailyStreak', 'endless10', 'legend',
]);

/** The exact bucket strings the schema accepts. Anything else is dropped. */
export const MOVE_BUCKETS = Object.freeze(['0-19', '20-39', '40-59', '60-99', '100+']);
export const DURATION_BUCKETS = Object.freeze(['<30s', '30-60s', '1-3m', '3-10m', '10m+']);

// --------------------------------------------------------------------- buckets

/** Coarse move-count bucket. Chosen so a difficulty cliff is still visible. */
export function bucketMoves(moves) {
  const n = Math.max(0, Math.floor(Number(moves) || 0));
  if (n < 20) return MOVE_BUCKETS[0];
  if (n < 40) return MOVE_BUCKETS[1];
  if (n < 60) return MOVE_BUCKETS[2];
  if (n < 100) return MOVE_BUCKETS[3];
  return MOVE_BUCKETS[4];
}

/** Coarse duration bucket. */
export function bucketDuration(ms) {
  const n = Math.max(0, Number(ms) || 0);
  if (n < 30_000) return DURATION_BUCKETS[0];
  if (n < 60_000) return DURATION_BUCKETS[1];
  if (n < 180_000) return DURATION_BUCKETS[2];
  if (n < 600_000) return DURATION_BUCKETS[3];
  return DURATION_BUCKETS[4];
}

// ------------------------------------------------------------------ validation

function coerceProp(name, value) {
  if (name === 'mode' || name === 'powerup' || name === 'locale') {
    return ENUM_VALUES[name].includes(value) ? value : null;
  }
  if (name === 'achievement') {
    return ACHIEVEMENT_IDS.includes(value) ? value : null;
  }
  if (name === 'movesBucket') return MOVE_BUCKETS.includes(value) ? value : null;
  if (name === 'durationBucket') return DURATION_BUCKETS.includes(value) ? value : null;
  // Every remaining prop is a non-negative integer.
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : null;
}

/**
 * Validate and sanitise one event.
 * Returns `null` when the event is unknown, so nothing unallowlisted is queued.
 */
export function sanitiseEvent(name, props) {
  const schema = EVENT_SCHEMA[name];
  if (!schema) return null;
  const source = props && typeof props === 'object' && !Array.isArray(props) ? props : {};
  const clean = {};
  for (const key of schema.props) {
    if (!Object.prototype.hasOwnProperty.call(source, key)) continue;
    const value = coerceProp(key, source[key]);
    if (value === null) continue;
    clean[key] = value;
  }
  return { name, props: clean, ts: Date.now() };
}

// ---------------------------------------------------------------------- queue

let queue = [];
let transport = null;
let storage = null;

/** Point the module at a transport. Passing null disables sending entirely. */
export function configureAnalytics({ send = null, store = null } = {}) {
  transport = typeof send === 'function' ? send : null;
  storage = store || null;
}

/** Current queue depth, for tests and for the settings summary. */
export function queueSize() {
  return queue.length;
}

/** Drop the queue. Used by tests and when consent is revoked. */
export function clearQueue() {
  queue = [];
  if (storage) {
    try { storage.removeItem(QUEUE_KEY); } catch { /* storage may be blocked */ }
  }
}

function persistQueue() {
  if (!storage) return;
  try {
    storage.setItem(QUEUE_KEY, JSON.stringify(queue.slice(-MAX_QUEUE)));
  } catch { /* a full or blocked store must not break play */ }
}

function restoreQueue() {
  if (!storage) return;
  try {
    const parsed = JSON.parse(storage.getItem(QUEUE_KEY) || '[]');
    if (Array.isArray(parsed)) {
      // Only accept events that still match the schema; a stale or tampered
      // queue must not be able to inject arbitrary payloads.
      queue = parsed
        .filter(item => item && typeof item.name === 'string')
        .map(item => sanitiseEvent(item.name, item.props))
        .filter(Boolean)
        .slice(-MAX_QUEUE);
    }
  } catch { /* ignore a corrupt queue */ }
}

/**
 * Record one event.
 *
 * No-op unless the player has granted `analytics` consent. Returns true when
 * the event was queued, which lets callers and tests assert the gate.
 */
export function track(save, name, props) {
  if (!hasConsent(save, 'analytics')) return false;
  const event = sanitiseEvent(name, props);
  if (!event) return false;
  queue.push(event);
  if (queue.length > MAX_QUEUE) queue.splice(0, queue.length - MAX_QUEUE);
  persistQueue();
  return true;
}

/**
 * Send everything queued. Only runs with consent and a transport, so an
 * offline guest session simply accumulates nothing and loses nothing.
 * Resolves to the number of events sent.
 */
export async function flush(save) {
  if (!hasConsent(save, 'analytics')) { clearQueue(); return 0; }
  if (!transport) return queue.length;
  if (!queue.length) return 0;
  const batch = queue.slice();
  try {
    await transport(batch);
    queue = queue.slice(batch.length);
    persistQueue();
    return batch.length;
  } catch {
    // Keep the batch for the next attempt; a failed send is not data loss.
    return 0;
  }
}

/** Load any persisted queue. Called once at startup. */
export function hydrateQueue(store = null) {
  storage = store || storage;
  queue = [];
  restoreQueue();
  return queue.length;
}

export const __internals = { QUEUE_KEY, MAX_QUEUE, coerceProp, get queue() { return queue; } };

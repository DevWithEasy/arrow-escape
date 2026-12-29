import { hasConsent } from './consent.js';

/**
 * Privacy-safe crash reporting.
 *
 * A crash report is the single most likely place for a leak, because it is
 * built from an exception the app did not plan for. So this module treats every
 * input as hostile:
 *
 *   - **Nothing from the save is ever attached.** Progress, scores, locale and
 *     power-up counts are gameplay data, not diagnostic data.
 *   - **Messages are scrubbed.** URLs, email addresses, long digit runs and
 *     anything that looks like a token are replaced before the text is kept,
 *     and the result is truncated.
 *   - **Stacks keep function names only.** File paths, line numbers and source
 *     URLs are dropped; a frame count is enough to locate a regression.
 *   - **Context is allowlisted.** Only the keys listed in `CONTEXT_KEYS` may
 *     appear, and each is coerced to a number or a short enum.
 *   - **Opt-in and queued.** Without `crash` consent nothing is recorded, and
 *     without a transport nothing is sent.
 */

const QUEUE_KEY = 'arrow-escape-crash-v1';
/** How many crash reports to hold before dropping the oldest. */
export const MAX_QUEUE = 25;
const MAX_MESSAGE = 200;
const MAX_FRAMES = 8;

/** Context keys a caller may attach. Anything else is dropped. */
export const CONTEXT_KEYS = Object.freeze(['component', 'screen', 'mode', 'level']);

/** Allowed values for the enum context keys. */
export const CONTEXT_ENUMS = Object.freeze({
  screen: ['menu', 'game', 'loader', 'error'],
  mode: ['levels', 'endless', 'daily'],
});

const PATTERNS = Object.freeze([
  // Absolute URLs, including data: and blob: sources.
  { regex: /\b(?:https?|data|blob|file):\/\/\S+/gi, replace: '[url]' },
  // Email addresses.
  { regex: /[\w.+-]+@[\w-]+\.[\w.]+/g, replace: '[email]' },
  // Long digit runs: account numbers, timestamps, ids.
  { regex: /\b\d{7,}\b/g, replace: '[number]' },
  // Bearer/API-key style tokens.
  { regex: /\b(?:sk|pk|ghp|gho|xox[bap])[-_][A-Za-z0-9_-]{8,}/g, replace: '[token]' },
  // Hex blobs of 16+ characters.
  { regex: /\b[A-Fa-f0-9]{16,}\b/g, replace: '[hex]' },
]);

/**
 * Scrub a free-form error message.
 * Exported so the test suite can prove the redaction directly.
 */
export function redactMessage(input) {
  let text = typeof input === 'string' ? input : String(input ?? '');
  for (const { regex, replace } of PATTERNS) text = text.replace(regex, replace);
  // Collapse whitespace and cut anything absurdly long.
  text = text.replace(/\s+/g, ' ').trim();
  return text.length > MAX_MESSAGE ? `${text.slice(0, MAX_MESSAGE - 1)}…` : text;
}

/**
 * Reduce a stack trace to function names only.
 * File paths, line numbers and source URLs are deliberately discarded.
 */
export function summariseStack(stack) {
  if (typeof stack !== 'string') return [];
  return stack
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean)
    // The first line of a V8 stack is the error message, not a frame.
    .filter(line => /^at\s/.test(line))
    .map(line => {
      // V8: "at fnName (file:line:col)" / "at file:line:col"
      const named = line.match(/^\s*at\s+(.*?)\s+\(/);
      if (named) return redactMessage(named[1]);
      const bare = line.match(/^\s*at\s+(.+)$/);
      if (bare) return redactMessage(bare[1].replace(/[:\d]+$/, ''));
      return redactMessage(line);
    })
    .filter(frame => frame.length > 0)
    .slice(0, MAX_FRAMES);
}

/** Coerce and allowlist one context value. Returns null when unusable. */
function coerceContext(key, value) {
  const enumValues = CONTEXT_ENUMS[key];
  if (enumValues) return enumValues.includes(value) ? value : null;
  if (key === 'level') {
    const n = Number(value);
    return Number.isFinite(n) && n >= 0 ? Math.floor(n) : null;
  }
  if (key === 'component') {
    // A component name is a short identifier, never free text.
    return typeof value === 'string' && /^[A-Za-z0-9_$.]{1,40}$/.test(value) ? value : null;
  }
  return null;
}

/** Build a report object from arbitrary caller input. */
export function buildCrashReport(error, context = {}) {
  const source = error instanceof Error ? error : new Error(String(error ?? 'unknown error'));
  const safeContext = {};
  const raw = context && typeof context === 'object' ? context : {};
  for (const key of CONTEXT_KEYS) {
    if (!Object.prototype.hasOwnProperty.call(raw, key)) continue;
    const value = coerceContext(key, raw[key]);
    if (value !== null) safeContext[key] = value;
  }
  return {
    message: redactMessage(source.message || source.name || 'unknown error'),
    name: redactMessage(source.name || 'Error'),
    frames: summariseStack(source.stack),
    context: safeContext,
    ts: Date.now(),
  };
}

let queue = [];
let transport = null;
let storage = null;

/** Point the module at a transport. Passing null disables sending. */
export function configureCrashReporting({ send = null, store = null } = {}) {
  transport = typeof send === 'function' ? send : null;
  storage = store || storage;
}

export function crashQueueSize() {
  return queue.length;
}

export function clearCrashQueue() {
  queue = [];
  if (storage) {
    try { storage.removeItem(QUEUE_KEY); } catch { /* storage may be blocked */ }
  }
}

function persistQueue() {
  if (!storage) return;
  try {
    storage.setItem(QUEUE_KEY, JSON.stringify(queue.slice(-MAX_QUEUE)));
  } catch { /* a blocked store must not break play */ }
}

/**
 * Record a crash. No-op without `crash` consent.
 * Never throws: reporting must not turn a bug into a second bug.
 */
export function reportCrash(save, error, context = {}) {
  if (!hasConsent(save, 'crash')) return null;
  let report;
  try {
    report = buildCrashReport(error, context);
  } catch {
    return null;
  }
  queue.push(report);
  if (queue.length > MAX_QUEUE) queue.splice(0, queue.length - MAX_QUEUE);
  persistQueue();
  return report;
}

/**
 * Send everything queued. Consent-gated and transport-gated, so a guest with no
 * backend configured simply drops the queue instead of leaking it.
 */
export async function flushCrashes(save) {
  if (!hasConsent(save, 'crash')) { clearCrashQueue(); return 0; }
  if (!transport) return queue.length;
  if (!queue.length) return 0;
  const batch = queue.slice();
  try {
    await transport(batch);
    queue = queue.slice(batch.length);
    persistQueue();
    return batch.length;
  } catch {
    return 0;
  }
}

export function hydrateCrashQueue(store = null) {
  storage = store || storage;
  try {
    const parsed = JSON.parse(storage?.getItem(QUEUE_KEY) || '[]');
    queue = Array.isArray(parsed) ? parsed.slice(-MAX_QUEUE) : [];
  } catch {
    queue = [];
  }
  return queue.length;
}

export const __internals = { QUEUE_KEY, MAX_QUEUE, MAX_MESSAGE, MAX_FRAMES, PATTERNS, get queue() { return queue; } };

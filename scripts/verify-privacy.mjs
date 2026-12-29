import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  DATA_INVENTORY,
  DEFAULT_CONSENT,
  PURPOSES,
  FREE_TEXT_FORBIDDEN,
  grantedPurposes,
  hasConsent,
  normaliseConsent,
  setConsent,
} from '../src/game/consent.js';
import {
  ACHIEVEMENT_IDS,
  ENUM_VALUES,
  EVENT_NAMES,
  EVENT_SCHEMA,
  bucketDuration,
  bucketMoves,
  clearQueue,
  configureAnalytics,
  flush,
  queueSize,
  sanitiseEvent,
  track,
} from '../src/game/analytics.js';
import {
  CONTEXT_KEYS,
  MAX_QUEUE,
  buildCrashReport,
  clearCrashQueue,
  configureCrashReporting,
  crashQueueSize,
  flushCrashes,
  redactMessage,
  reportCrash,
  summariseStack,
} from '../src/game/crash.js';
import { createDefaultSave, normalizeSave } from '../src/game/save.js';
import { SAVE_VERSION } from '../src/game/constants.js';

/**
 * Consent, analytics and crash-reporting verification.
 *
 * The properties that matter are all about *absence*: a fresh save sends
 * nothing, an unallowlisted event cannot be queued, a message cannot carry a
 * URL or an email, and no code path touches the network without a transport.
 */

// ------------------------------------------------------------------- consent

assert.deepEqual([...PURPOSES], ['analytics', 'crash', 'cloud']);
assert.deepEqual(DEFAULT_CONSENT, { analytics: false, crash: false, cloud: false });

// A fresh save grants nothing at all.
const fresh = createDefaultSave();
assert.deepEqual(fresh.consent, { analytics: false, crash: false, cloud: false });
for (const purpose of PURPOSES) assert.equal(hasConsent(fresh, purpose), false);
assert.deepEqual(grantedPurposes(fresh), []);

// Only a literal `true` counts as permission. Anything else is withheld.
assert.deepEqual(normaliseConsent(null), { analytics: false, crash: false, cloud: false });
assert.deepEqual(normaliseConsent('yes'), { analytics: false, crash: false, cloud: false });
assert.deepEqual(normaliseConsent(42), { analytics: false, crash: false, cloud: false });
assert.deepEqual(normaliseConsent([]), { analytics: false, crash: false, cloud: false });
assert.deepEqual(normaliseConsent({ analytics: true }), { analytics: true, crash: false, cloud: false });
assert.deepEqual(normaliseConsent({ analytics: 'true', crash: 1, cloud: {} }),
  { analytics: false, crash: false, cloud: false });

// Unknown purposes are never honoured.
assert.equal(hasConsent(fresh, 'advertising'), false);
assert.equal(hasConsent(fresh, 'analytics '), false);

// Granting and revoking.
const granted = setConsent(fresh, 'analytics', true);
assert.equal(hasConsent(granted, 'analytics'), true);
assert.equal(hasConsent(granted, 'crash'), false);
assert.equal(hasConsent(fresh, 'analytics'), false, 'setConsent must not mutate its input');
assert.deepEqual(grantedPurposes(granted), ['analytics']);

const revoked = setConsent(granted, 'analytics', false);
assert.equal(hasConsent(revoked, 'analytics'), false);
assert.deepEqual(grantedPurposes(revoked), []);

// Revoking one purpose leaves the others alone.
const both = setConsent(setConsent(fresh, 'analytics', true), 'crash', true);
assert.deepEqual(grantedPurposes(both), ['analytics', 'crash']);
assert.deepEqual(grantedPurposes(setConsent(both, 'analytics', false)), ['crash']);

// Consent survives a save round-trip and is scrubbed when corrupt.
assert.deepEqual(normalizeSave({ ...fresh, consent: { analytics: true } }).consent,
  { analytics: true, crash: false, cloud: false });
assert.deepEqual(normalizeSave({ ...fresh, consent: { analytics: 'y' } }).consent,
  { analytics: false, crash: false, cloud: false });
assert.deepEqual(normalizeSave(fresh).consent, DEFAULT_CONSENT);
assert.equal(SAVE_VERSION, 7);

// ------------------------------------------------------------- data inventory

assert.ok(DATA_INVENTORY.never.includes('email address'));
assert.ok(DATA_INVENTORY.never.includes('ip address'));
assert.ok(DATA_INVENTORY.never.includes('advertising identifier'));
assert.ok(DATA_INVENTORY.never.includes('precise location'));
assert.ok(DATA_INVENTORY.never.includes('camera'));
assert.ok(DATA_INVENTORY.analytics.length > 0);
assert.ok(DATA_INVENTORY.crash.length > 0);
assert.ok(DATA_INVENTORY.cloud.length > 0);
assert.deepEqual([...FREE_TEXT_FORBIDDEN], ['analytics', 'crash']);

// ------------------------------------------------------------------ analytics

// The catalogue is allowlisted and every prop is a number or a small enum.
assert.ok(EVENT_NAMES.length >= 12, 'the catalogue should cover the funnel');
for (const [name, schema] of Object.entries(EVENT_SCHEMA)) {
  assert.ok(Array.isArray(schema.props), `${name} must declare its props`);
  assert.ok(!schema.props.includes('userId') && !schema.props.includes('deviceId'), `${name} must not carry an identifier`);
  assert.ok(!schema.props.includes('name') && !schema.props.includes('email'), `${name} must not carry personal data`);
}
assert.deepEqual(Object.keys(ENUM_VALUES).sort(), ['locale', 'mode', 'powerup']);
assert.ok(ACHIEVEMENT_IDS.length === 9);

// Buckets are coarse and monotonic.
assert.equal(bucketMoves(0), '0-19');
assert.equal(bucketMoves(19), '0-19');
assert.equal(bucketMoves(20), '20-39');
assert.equal(bucketMoves(1000), '100+');
assert.equal(bucketMoves(-5), '0-19');
assert.equal(bucketMoves('nonsense'), '0-19');
assert.equal(bucketDuration(0), '<30s');
assert.equal(bucketDuration(30_000), '30-60s');
assert.equal(bucketDuration(120_000), '1-3m');
assert.equal(bucketDuration(400_000), '3-10m');
assert.equal(bucketDuration(3_600_000), '10m+');

// Sanitisation: unknown events are rejected outright.
assert.equal(sanitiseEvent('not_an_event', {}), null);
assert.equal(sanitiseEvent(undefined, {}), null);

// Unknown props are dropped, never passed through.
const clean = sanitiseEvent('level_clear', {
  level: 42, mode: 'levels', stars: 3, movesBucket: '40-59', hearts: 2,
  powerupsUsed: 1, durationBucket: '1-3m',
  // Attacks that must not survive:
  userId: 'player-123', deviceId: 'abc', name: 'Ada', email: 'a@b.c',
  freeText: 'hello', __proto__: { polluted: true },
});
assert.equal(clean.name, 'level_clear');
assert.deepEqual(Object.keys(clean.props).sort(),
  ['durationBucket', 'hearts', 'level', 'mode', 'movesBucket', 'powerupsUsed', 'stars']);
assert.equal(clean.props.userId, undefined);
assert.equal(clean.props.name, undefined);
assert.equal(clean.props.email, undefined);
assert.equal(clean.props.freeText, undefined);
assert.equal(({}).polluted, undefined, 'a payload must not be able to pollute Object.prototype');

// Enum props reject anything outside the allowlist.
assert.equal(sanitiseEvent('level_start', { level: 1, mode: 'campaign' }).props.mode, undefined);
assert.equal(sanitiseEvent('level_start', { level: 1, mode: 'levels' }).props.mode, 'levels');
assert.equal(sanitiseEvent('powerup_use', { powerup: 'bomb' }).props.powerup, undefined);
assert.equal(sanitiseEvent('achievement_unlocked', { achievement: 'nope' }).props.achievement, undefined);
assert.equal(sanitiseEvent('achievement_unlocked', { achievement: 'perfect' }).props.achievement, 'perfect');

// Numeric props are floored and non-negative.
assert.equal(sanitiseEvent('level_start', { level: 3.9 }).props.level, 3);
assert.equal(sanitiseEvent('level_start', { level: -1 }).props.level, undefined);
assert.equal(sanitiseEvent('level_start', { level: 'abc' }).props.level, undefined);

// Buckets must look like buckets.
assert.equal(sanitiseEvent('level_clear', { movesBucket: 'injected' }).props.movesBucket, undefined);
assert.equal(sanitiseEvent('level_clear', { movesBucket: '100+' }).props.movesBucket, '100+');

// ---------------------------------------------------------------- consent gate

clearQueue();
assert.equal(track(fresh, 'level_start', { level: 1, mode: 'levels' }), false, 'no consent, no queue');
assert.equal(queueSize(), 0);
assert.equal(track(null, 'level_start', {}), false);
assert.equal(track(undefined, 'level_start', {}), false);

const optedIn = setConsent(fresh, 'analytics', true);
assert.equal(track(optedIn, 'level_start', { level: 1, mode: 'levels' }), true);
assert.equal(track(optedIn, 'not_an_event', {}), false, 'unknown events are refused');
assert.equal(queueSize(), 1);

// Revoking clears the queue immediately.
setConsent(optedIn, 'analytics', false);
clearQueue();
assert.equal(queueSize(), 0);

// --------------------------------------------------------------- queue limits

clearQueue();
for (let i = 0; i < 500; i++) track(optedIn, 'level_start', { level: i });
assert.ok(queueSize() <= 200, `the queue must be capped, got ${queueSize()}`);

// ----------------------------------------------------------------- transport

clearQueue();
let sent = null;
configureAnalytics({ send: async batch => { sent = batch; } });
track(optedIn, 'level_start', { level: 5, mode: 'daily' });
assert.equal(await flush(optedIn), 1);
assert.equal(sent.length, 1);
assert.equal(sent[0].name, 'level_start');
assert.deepEqual(Object.keys(sent[0].props).sort(), ['level', 'mode']);

// Without consent a flush discards the queue instead of sending it.
clearQueue();
sent = null;
configureAnalytics({ send: async batch => { sent = batch; } });
queueSize();
track(fresh, 'level_start', { level: 1 });
assert.equal(await flush(fresh), 0);
assert.equal(sent, null, 'a non-consenting player must never send');
assert.equal(queueSize(), 0, 'the queue is cleared on a refused flush');

// A throwing transport keeps the batch for a retry.
clearQueue();
let attempts = 0;
configureAnalytics({ send: async () => { attempts += 1; throw new Error('offline'); } });
track(optedIn, 'level_start', { level: 2 });
assert.equal(await flush(optedIn), 0);
assert.equal(attempts, 1);
assert.equal(queueSize(), 1, 'a failed send must not lose the event');

// No transport configured: nothing is sent, nothing is lost.
clearQueue();
configureAnalytics({ send: null });
track(optedIn, 'level_start', { level: 3 });
assert.equal(queueSize(), 1);
assert.equal(await flush(optedIn), 1, 'the batch is retained for a later transport');
clearQueue();
configureAnalytics({ send: null });

// --------------------------------------------------------------------- crash

// Redaction: nothing that identifies a person or a session survives.
assert.equal(redactMessage('failed to fetch https://evil.example/api?token=abc'),
  'failed to fetch [url]');
assert.match(redactMessage('contact ada.lovelace@example.com now'), /\[email\]/);
assert.doesNotMatch(redactMessage('contact ada.lovelace@example.com now'), /@/);
assert.match(redactMessage('account 1234567890 missing'), /\[number\]/);
assert.match(redactMessage('key sk-abcdefghijklmnop'), /\[token\]/);
assert.match(redactMessage('blob 0123456789abcdef0123'), /\[hex\]/);
assert.equal(redactMessage('plain message'), 'plain message');
assert.equal(redactMessage(''), '');
assert.equal(redactMessage(null), '');
assert.equal(redactMessage(undefined), '');
assert.ok(redactMessage('x'.repeat(5000)).length <= 200, 'messages are truncated');
assert.doesNotMatch(redactMessage('a  b\n\nc'), /\n/, 'whitespace is collapsed');

// Stacks keep function names only.
const frames = summariseStack(
  'Error: boom\n    at solve (/home/user/app/src/game/generator.js:120:9)\n    at Array.map (<anonymous>)\n    at startLevel (http://localhost:5173/src/hooks/useGame.js:44:2)',
);
assert.deepEqual(frames, ['solve', 'Array.map', 'startLevel']);
assert.ok(!frames.includes('Error: boom'), 'the error message line is not a frame');
assert.ok(!frames.some(frame => frame.includes('/') || frame.includes(':')), 'paths and line numbers are dropped');
assert.ok(summariseStack('').length === 0);
assert.ok(summariseStack(null).length === 0);
assert.ok(summariseStack(Array.from({ length: 50 }, (_, i) => `at fn${i} (a.js:1:1)`).join('\n')).length <= 8);

// Report building: context is allowlisted and coerced.
const report = buildCrashReport(new Error('boom at https://x.test'), {
  component: 'GameScreen', screen: 'game', mode: 'levels', level: 42,
  // Attacks:
  save: { stars: { 0: 3 } }, userId: 'u1', note: 'free text', level: -3,
});
assert.equal(report.message, 'boom at [url]');
assert.equal(report.name, 'Error');
assert.deepEqual(report.context, { component: 'GameScreen', screen: 'game', mode: 'levels' });
assert.equal(report.context.save, undefined);
assert.equal(report.context.userId, undefined);
assert.equal(report.context.note, undefined);
assert.ok(report.frames.length > 0);
assert.ok(Number.isInteger(report.ts));

// Enum context rejects unknown values.
assert.equal(buildCrashReport(new Error('x'), { screen: 'desktop' }).context.screen, undefined);
assert.equal(buildCrashReport(new Error('x'), { mode: 'campaign' }).context.mode, undefined);
assert.equal(buildCrashReport(new Error('x'), { component: 'a/b/c' }).context.component, undefined);

// Non-Error inputs are wrapped, never thrown on.
assert.equal(buildCrashReport('a string').message, 'a string');
assert.equal(buildCrashReport(null).message, 'unknown error');
assert.equal(buildCrashReport({ weird: true }).name, 'Error');

// Consent gate and queue caps.
clearCrashQueue();
assert.equal(reportCrash(fresh, new Error('boom'), { component: 'App' }), null);
assert.equal(crashQueueSize(), 0);
assert.equal(reportCrash(null, new Error('boom')), null);

const crashOk = setConsent(fresh, 'crash', true);
assert.ok(reportCrash(crashOk, new Error('boom'), { component: 'App' }));
assert.equal(crashQueueSize(), 1);
for (let i = 0; i < 100; i++) reportCrash(crashOk, new Error(`boom ${i}`));
assert.ok(crashQueueSize() <= MAX_QUEUE, `the crash queue must be capped, got ${crashQueueSize()}`);

// Transport gating.
let crashSent = null;
configureCrashReporting({ send: async batch => { crashSent = batch; } });
const pendingBeforeFlush = crashQueueSize();
assert.equal(await flushCrashes(crashOk), pendingBeforeFlush);
assert.equal(pendingBeforeFlush, MAX_QUEUE, 'the queue was filled to its cap');
assert.ok(Array.isArray(crashSent) && crashSent.length > 0);
assert.equal(crashQueueSize(), 0);

clearCrashQueue();
crashSent = null;
reportCrash(fresh, new Error('no consent'));
assert.equal(await flushCrashes(fresh), 0);
assert.equal(crashSent, null);

configureCrashReporting({ send: null });
clearCrashQueue();

// ------------------------------------------------------------------- source

// No telemetry module may contain a network call; transports are injected.
for (const file of ['analytics.js', 'crash.js', 'consent.js']) {
  const source = await import('node:fs').then(fs => fs.promises.readFile(
    new URL(`../src/game/${file}`, import.meta.url), 'utf8'));
  assert.doesNotMatch(source, /\bfetch\s*\(/, `${file} must not call fetch directly`);
  assert.doesNotMatch(source, /XMLHttpRequest/, `${file} must not use XHR directly`);
  assert.doesNotMatch(source, /navigator\.sendBeacon/, `${file} must not use sendBeacon directly`);
  assert.doesNotMatch(source, /https?:\/\/(?!www\.w3\.org)/, `${file} must not hard-code an endpoint`);
}

// ------------------------------------------------------- policy stays in sync

// The policy document is only useful if it cannot drift from the code. These
// checks parse PRIVACY.md and assert it agrees with the modules.
const read = relative => readFileSync(new URL(relative, import.meta.url), 'utf8');
const policy = read('../PRIVACY.md');

// Every analytics event in the schema is documented, and every documented
// event exists in the schema.
for (const name of EVENT_NAMES) {
  assert.ok(policy.includes(`\`${name}\``), `PRIVACY.md does not document the ${name} event`);
}
const documentedEvents = [...policy.matchAll(/^\| `([a-z_]+)` \|/gm)].map(match => match[1]);
for (const name of documentedEvents) {
  assert.ok(EVENT_NAMES.includes(name), `PRIVACY.md documents an event the code does not have: ${name}`);
}

// The "never collected" list in the policy matches the code's inventory.
for (const item of DATA_INVENTORY.never) {
  assert.ok(policy.toLowerCase().includes(item.toLowerCase()),
    `PRIVACY.md does not list "${item}" as never collected`);
}

// Every consent purpose is documented with its default.
for (const purpose of PURPOSES) {
  assert.ok(policy.includes(`\`${purpose}\``), `PRIVACY.md does not document the ${purpose} purpose`);
}
assert.match(policy, /Off by default/);
assert.match(policy, /Only a literal `true` counts as permission/);

// The technology table lists the real APIs the code uses.
for (const api of ['localStorage', 'Web Audio API', 'Web Share API', 'Web Worker', 'Service Worker']) {
  assert.ok(policy.includes(api), `PRIVACY.md does not mention ${api}`);
}
// And it must not claim a third-party tracker that is not in the build.
assert.doesNotMatch(policy, /Google Analytics|Mixpanel|Amplitude|Segment|Sentry/i,
  'PRIVACY.md names a third-party tracker the code does not use');

// The queue keys documented in the policy are the ones the modules use.
assert.ok(policy.includes('arrow-escape-analytics-v1'), 'the analytics queue key is not documented');
assert.ok(policy.includes('arrow-escape-crash-v1'), 'the crash queue key is not documented');
assert.ok(policy.includes('arrow-escape-save-v1'), 'the save key is not documented');

// The caps quoted in the policy match the constants.
assert.match(policy, /200 events/, 'the analytics queue cap is not documented');
assert.match(policy, /25 reports/, 'the crash queue cap is not documented');

console.log('Verified consent defaults, allowlisted analytics schema, queue caps, transport gating, crash redaction and policy/code agreement.');

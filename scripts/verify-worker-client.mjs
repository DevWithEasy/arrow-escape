import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { generateLevel, LEVELS } from '../src/game/generator.js';

const previousWindow = globalThis.window;
const previousWorker = globalThis.Worker;
const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
let client;

class MockWorker {
  static instances = [];
  constructor(url, options) {
    this.url = url;
    this.options = options;
    MockWorker.instances.push(this);
  }
  postMessage({ id, config }) {
    setTimeout(() => this.onmessage?.({ data: { id, ok: true, level: generateLevel(config) } }), 5);
  }
  terminate() { this.terminated = true; }
}

try {
  globalThis.window = {};
  globalThis.Worker = MockWorker;
  client = await server.ssrLoadModule('/src/game/levelGeneratorClient.js');
  assert.equal(client.shouldUseGeneratorWorker(LEVELS[0]), false);
  assert.equal(client.shouldUseGeneratorWorker(LEVELS[99]), true);
  assert.equal(MockWorker.instances.length, 0, 'worker should be created lazily');

  const first = client.requestLevelInWorker(LEVELS[99]);
  assert.equal(MockWorker.instances.length, 1);
  assert.deepEqual(await first.promise, generateLevel(LEVELS[99]));
  const second = client.requestLevelInWorker(LEVELS[99]);
  assert.equal(MockWorker.instances.length, 1, 'worker should be reused');
  second.cancel();
  assert.equal(await second.promise, null, 'cancelled requests should resolve as stale');

  client.disposeLevelGenerator();
  delete globalThis.Worker;
  delete globalThis.window;
  const fallback = client.requestLevelInWorker(LEVELS[99]);
  assert.deepEqual(await fallback.promise, generateLevel(LEVELS[99]), 'missing Worker should use the deterministic fallback');
  console.log('Verified lazy worker creation, reuse, cancellation, and no-Worker fallback.');
} finally {
  client?.disposeLevelGenerator();
  if (previousWindow === undefined) delete globalThis.window;
  else globalThis.window = previousWindow;
  if (previousWorker === undefined) delete globalThis.Worker;
  else globalThis.Worker = previousWorker;
  await server.close();
}

import assert from 'node:assert/strict';
import { Worker } from 'node:worker_threads';
import { generateLevel, validateLevel, LEVELS, endlessConfig } from '../src/game/generator.js';

const workerUrl = new URL('../src/game/levelGenerator.worker.js', import.meta.url).href;
// Bridge the browser worker's small self.onmessage/self.postMessage surface to
// Node's worker threads so the actual worker module is exercised in CI.
const harness = `
  import { parentPort } from 'node:worker_threads';
  globalThis.self = { postMessage: message => parentPort.postMessage(message) };
  await import(${JSON.stringify(workerUrl)});
  parentPort.on('message', data => globalThis.self.onmessage({ data }));
`;
const worker = new Worker(harness, { eval: true, type: 'module' });
const pending = new Map();
let nextId = 1;

worker.on('message', message => {
  const request = pending.get(message.id);
  if (!request) return;
  pending.delete(message.id);
  request.resolve(message);
});
worker.on('error', error => {
  for (const request of pending.values()) request.reject(error);
  pending.clear();
});

function request(config) {
  const id = nextId++;
  const promise = new Promise((resolve, reject) => pending.set(id, { resolve, reject }));
  worker.postMessage({ id, config });
  return promise;
}

async function withTimeout(promise, label) {
  let timer;
  try {
    return await Promise.race([
      promise,
      new Promise((_, reject) => { timer = setTimeout(() => reject(new Error(`Timed out: ${label}`)), 15000); }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

try {
  for (const config of [LEVELS[99], endlessConfig(40, 12345)]) {
    const response = await withTimeout(request(config), `worker generation ${config.size}`);
    assert.equal(response.ok, true, response.error);
    assert.deepEqual(response.level, generateLevel(config), 'worker and main-thread generation must be deterministic');
    assert.equal(response.level.solvable, true);
    assert.equal(validateLevel(response.level).valid, true);
  }

  const errorResponse = await withTimeout(request(null), 'worker error response');
  assert.equal(errorResponse.ok, false);
  assert.equal(typeof errorResponse.error, 'string');
  console.log('Verified Web Worker generation, deterministic level payloads, validation, and error responses.');
} finally {
  for (const request of pending.values()) request.reject(new Error('Worker test terminated'));
  pending.clear();
  await worker.terminate();
}

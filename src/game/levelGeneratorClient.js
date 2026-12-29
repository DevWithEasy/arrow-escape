import { generateLevel } from './generator.js';

export const GENERATOR_WORKER_MIN_SIZE = 22;

let worker = null;
let workerBroken = false;
let nextRequestId = 1;
let activeRequestId = null;
const pending = new Map();

export function shouldUseGeneratorWorker(config) {
  return Number(config?.size) >= GENERATOR_WORKER_MIN_SIZE;
}

function rejectPending(error, failedWorker = null) {
  for (const [id, request] of pending) {
    if (failedWorker && request.worker !== failedWorker) continue;
    pending.delete(id);
    request.reject(error);
  }
}

function handleWorkerError(failedWorker, event) {
  const error = new Error(event?.message || 'The level generator worker stopped unexpectedly.');
  if (worker === failedWorker) {
    worker = null;
    activeRequestId = null;
    workerBroken = true;
  }
  failedWorker.terminate();
  rejectPending(error, failedWorker);
}

function getWorker() {
  // SSR and jsdom do not provide a browser Worker. Keep the synchronous
  // generator as a fallback instead of making those environments fail.
  if (workerBroken || typeof window === 'undefined' || typeof Worker === 'undefined') return null;
  if (worker) return worker;
  try {
    const instance = new Worker(new URL('./levelGenerator.worker.js', import.meta.url), { type: 'module' });
    instance.onmessage = event => {
      const { id, ok, level, error } = event.data || {};
      const request = pending.get(id);
      if (!request) return;
      pending.delete(id);
      if (activeRequestId === id) activeRequestId = null;
      if (ok) request.resolve(level);
      else request.reject(new Error(error || 'The level generator worker returned an error.'));
    };
    instance.onerror = event => handleWorkerError(instance, event);
    worker = instance;
    return instance;
  } catch {
    // A blocked worker (for example, a restrictive embed) should not make the
    // game unusable. Future requests use the main-thread fallback.
    workerBroken = true;
    return null;
  }
}

// Returns a cancellable request. Cancellation resolves with null; callers also
// use a run token so a late fallback/worker result can never commit stale UI.
export function requestLevelInWorker(config) {
  const id = nextRequestId++;
  const instance = getWorker();

  if (!instance) {
    let cancelled = false;
    const promise = Promise.resolve().then(() => cancelled ? null : generateLevel(config));
    return {
      id,
      promise,
      cancel() { cancelled = true; },
    };
  }

  let request;
  const promise = new Promise((resolve, reject) => {
    request = { resolve, reject, worker: instance };
    pending.set(id, request);
  });
  const cancel = () => {
    if (!pending.has(id)) return;
    pending.delete(id);
    request.resolve(null);
    // Cancelling the running computation must actually stop the Worker;
    // otherwise rapid restarts leave old levels consuming the single queue.
    if (activeRequestId === id) {
      instance.terminate();
      if (worker === instance) worker = null;
      activeRequestId = null;
      for (const [remainingId, remaining] of pending) {
        pending.delete(remainingId);
        remaining.resolve(null);
      }
    }
  };

  try {
    activeRequestId = id;
    instance.postMessage({ id, config });
  } catch (error) {
    pending.delete(id);
    activeRequestId = null;
    request.reject(error);
  }

  return { id, promise, cancel };
}

// Useful for tests and embedders that explicitly tear down the generator.
export function disposeLevelGenerator() {
  for (const request of pending.values()) request.resolve(null);
  pending.clear();
  worker?.terminate();
  worker = null;
  activeRequestId = null;
  workerBroken = false;
}

import { generateLevel } from './generator.js';

// Keep generation off the UI thread for large boards. The payload contains
// only structured-cloneable configuration and level data.
self.onmessage = event => {
  const { id, config } = event.data || {};
  try {
    const level = generateLevel(config);
    self.postMessage({ id, ok: true, level });
  } catch (error) {
    self.postMessage({
      id,
      ok: false,
      error: error instanceof Error ? error.message : String(error),
    });
  }
};

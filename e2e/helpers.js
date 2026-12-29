export const SAVE_KEY = 'arrow-escape-save-v1';

/** A save that marks the optional tutorial complete and unlocks the whole campaign. */
export const UNLOCKED_SAVE = {
  version: 7,
  unlocked: 99,
  stars: {},
  powerups: { hint: 5, eraser: 3, wand: 3 },
  sound: true,
  haptics: true,
  monochrome: true,
  highContrast: false,
  relaxed: false,
  coachSeen: true,
  tutorial: { completed: true, dismissedStep: null },
  musicVolume: 0.35,
  sfxVolume: 0.7,
  endlessBest: 0,
  bestScores: {},
  lastPlayed: 0,
  lastGiftAt: 0,
  locale: 'en',
  consent: { analytics: false, crash: false, cloud: false },
  daily: { lastDate: null, streak: 0, bestScore: 0, history: {} },
  achievements: { unlocked: [], counters: {} },
};

/**
 * Load the app with a clean (or seeded) save. `goto` first so the origin exists
 * before touching localStorage, then reload to boot with that save.
 */
export async function boot(page, save = null) {
  await page.goto('/');
  await page.evaluate(key => localStorage.removeItem(key), SAVE_KEY);
  if (save) {
    await page.evaluate(([key, value]) => localStorage.setItem(key, value), [SAVE_KEY, JSON.stringify(save)]);
  }
  await page.reload();
  await page.waitForSelector('button');
}

/** Start a campaign level by its zero-based index. */
export async function startLevel(page, index, save = UNLOCKED_SAVE) {
  await boot(page, { ...save, lastPlayed: index });
  await page.getByRole('button', { name: new RegExp(`Play — Level ${index + 1}`) }).click();
  await page.waitForSelector('[data-board]');
  // Generation may be asynchronous (worker) for large boards.
  await page.waitForSelector('g[aria-label^="Arrow pointing"]', { timeout: 30_000 });
}

/** All arrow shapes currently on the board. */
export const arrows = page => page.locator('g[aria-label^="Arrow pointing"]');

export async function readSave(page) {
  return page.evaluate(key => JSON.parse(localStorage.getItem(key)), SAVE_KEY);
}

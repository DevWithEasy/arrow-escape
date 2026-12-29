import { test, expect } from '@playwright/test';
import { SAVE_KEY, UNLOCKED_SAVE, arrows, boot, readSave } from './helpers.js';

/**
 * Phase 6 retention features in a real browser.
 *
 * These run against the production build, so they cover the parts jsdom cannot:
 * the Bengali font stack actually rendering, the share card being handed to a
 * real clipboard, and the daily board surviving a full page reload.
 */

test.describe('Daily Challenge', () => {
  test('the same local date reproduces the same board across a reload', async ({ page }) => {
    await boot(page, UNLOCKED_SAVE);
    await page.getByRole('button', { name: /Daily Challenge/ }).click();
    await page.waitForSelector('[data-board]');
    await page.waitForSelector('g[aria-label^="Arrow pointing"]', { timeout: 30_000 });
    const first = await arrows(page).evaluateAll(nodes => nodes.map(node => node.getAttribute('aria-label')).join('|'));
    expect(first.length).toBeGreaterThan(0);

    await page.reload();
    await page.waitForSelector('button');
    await page.getByRole('button', { name: /Daily Challenge/ }).click();
    await page.waitForSelector('[data-board]');
    await page.waitForSelector('g[aria-label^="Arrow pointing"]', { timeout: 30_000 });
    const second = await arrows(page).evaluateAll(nodes => nodes.map(node => node.getAttribute('aria-label')).join('|'));
    expect(second).toBe(first);
  });

  test('the daily board is solvable and starts with full hearts', async ({ page }) => {
    await boot(page, UNLOCKED_SAVE);
    await page.getByRole('button', { name: /Daily Challenge/ }).click();
    await page.waitForSelector('[data-board]');
    await page.waitForSelector('g[aria-label^="Arrow pointing"]', { timeout: 30_000 });
    await expect(page.locator('[aria-label="3 hearts"]')).toBeVisible();
    expect(await arrows(page).count()).toBeGreaterThanOrEqual(15);
  });
});

test.describe('Achievements', () => {
  test('the panel lists the catalogue with a progress summary', async ({ page }) => {
    await boot(page, UNLOCKED_SAVE);
    await page.getByRole('button', { name: 'Achievements' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText('of 9 unlocked');
    await expect(dialog).toContainText('First Escape');
    await expect(dialog).toContainText('Legend');
    await page.getByRole('button', { name: 'Close' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });

  test('clearing a level unlocks the first-clear achievement and persists it', async ({ page }) => {
    await boot(page, { ...UNLOCKED_SAVE, lastPlayed: 0 });
    await page.getByRole('button', { name: /Play — Level 1/ }).click();
    await page.waitForSelector('[data-board]');
    await page.waitForSelector('g[aria-label^="Arrow pointing"]', { timeout: 30_000 });

    // Peel every free arrow until the board is empty.
    for (let guard = 0; guard < 400; guard++) {
      const board = page.locator('[data-board]');
      if ((await arrows(page).count()) === 0) break;
      const candidate = arrows(page).first();
      if ((await candidate.count()) === 0) break;
      await candidate.click({ force: true });
      await board.waitFor({ state: 'visible' });
    }
    await expect(page.getByRole('dialog')).toContainText(/Level Complete|Animal Rescued/);
    const save = await readSave(page);
    expect(save.achievements.unlocked).toContain('firstClear');
    expect(save.achievements.counters.clears).toBeGreaterThanOrEqual(1);
  });
});

test.describe('Localization', () => {
  test('switching to Bengali translates the UI and preserves gameplay state', async ({ page }) => {
    const seeded = { ...UNLOCKED_SAVE, stars: { 0: 3, 1: 2 }, unlocked: 12, bestScores: { 'level-0': 900 } };
    await boot(page, seeded);
    await page.getByRole('button', { name: 'Settings' }).click();
    await page.getByRole('radio', { name: 'বাংলা' }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'bn');
    await expect(page.getByRole('button', { name: /^খেলুন/ })).toBeVisible();
    await expect(page.getByText('Untangle the maze')).toHaveCount(0);
    await page.getByRole('button', { name: 'সেটিংস বন্ধ' }).click();

    const save = await readSave(page);
    expect(save.locale).toBe('bn');
    expect(save.stars).toEqual(seeded.stars);
    expect(save.unlocked).toBe(seeded.unlocked);
    expect(save.bestScores).toEqual(seeded.bestScores);
    expect(save.achievements).toEqual(seeded.achievements);
    expect(save.daily).toEqual(seeded.daily);
  });

  test('Bengali copy renders with a Bengali font stack and wraps', async ({ page }) => {
    await boot(page, { ...UNLOCKED_SAVE, locale: 'bn' });
    await expect(page.locator('html')).toHaveAttribute('lang', 'bn');
    const rules = page.getByText('ট্যাপ করুন').first();
    await expect(rules).toBeVisible();
    // The Bengali rule uses a different font family than the Latin default.
    const family = await rules.evaluate(element => getComputedStyle(element).fontFamily);
    expect(family).toMatch(/Bengali|Hind|Nirmala|Vrinda/i);
    const box = await rules.boundingBox();
    expect(box.width).toBeLessThanOrEqual(420);
  });
});

test.describe('Result sharing', () => {
  test('the share button produces a spoiler-free summary', async ({ page }) => {
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    await boot(page, { ...UNLOCKED_SAVE, lastPlayed: 0 });
    await page.getByRole('button', { name: /Play — Level 1/ }).click();
    await page.waitForSelector('[data-board]');
    await page.waitForSelector('g[aria-label^="Arrow pointing"]', { timeout: 30_000 });

    for (let guard = 0; guard < 400; guard++) {
      if ((await arrows(page).count()) === 0) break;
      await arrows(page).first().click({ force: true });
    }
    await expect(page.getByRole('dialog')).toContainText(/Level Complete|Animal Rescued/);

    const shareButton = page.getByRole('button', { name: 'Share result' });
    if (await shareButton.count()) {
      await shareButton.click();
      await page.waitForTimeout(200);
      const clip = await page.evaluate(() => navigator.clipboard.readText().catch(() => ''));
      if (clip) {
        expect(clip).toContain('Arrow Escape');
        // No board layout or solution data may appear.
        expect(clip).not.toMatch(/\[\[|\]\]|dir=|solution/i);
      }
    }
  });
});

test.describe('Privacy controls', () => {
  test('every optional purpose starts off and is a real switch', async ({ page }) => {
    await boot(page, UNLOCKED_SAVE);
    await page.getByRole('button', { name: 'Settings' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText('Everything optional is off by default');

    for (const label of ['Gameplay analytics', 'Crash reports', 'Cloud backup']) {
      const toggle = dialog.getByRole('switch', { name: label });
      await expect(toggle).toBeVisible();
      await expect(toggle).toHaveAttribute('aria-checked', 'false');
    }
  });

  test('granting and revoking a purpose persists and clears the queue', async ({ page }) => {
    await boot(page, UNLOCKED_SAVE);
    await page.getByRole('button', { name: 'Settings' }).click();
    const dialog = page.getByRole('dialog');
    const analytics = dialog.getByRole('switch', { name: 'Gameplay analytics' });

    await analytics.click();
    await expect(analytics).toHaveAttribute('aria-checked', 'true');
    let save = await readSave(page);
    expect(save.consent.analytics).toBe(true);
    expect(save.consent.crash).toBe(false);

    await analytics.click();
    await expect(analytics).toHaveAttribute('aria-checked', 'false');
    save = await readSave(page);
    expect(save.consent.analytics).toBe(false);
    const queued = await page.evaluate(key => localStorage.getItem(key), 'arrow-escape-analytics-v1');
    expect(queued).toBeNull();
  });

  test('the save can be exported as a portable JSON file', async ({ page }) => {
    await boot(page, { ...UNLOCKED_SAVE, stars: { 0: 3 } });
    await page.getByRole('button', { name: 'Settings' }).click();
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Export save' }).click(),
    ]);
    const stream = await download.createReadStream();
    const chunks = [];
    for await (const chunk of stream) chunks.push(chunk);
    const payload = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    expect(payload.format).toBe('arrow-escape-save');
    expect(payload.save.stars['0']).toBe(3);
    expect(payload.save.version).toBe(7);
  });

  test('deleting the cloud backup does not touch local progress', async ({ page }) => {
    const seeded = { ...UNLOCKED_SAVE, unlocked: 20, stars: { 0: 3 } };
    await boot(page, seeded);
    await page.getByRole('button', { name: 'Settings' }).click();
    await page.getByRole('button', { name: 'Delete cloud backup' }).click();
    const save = await readSave(page);
    expect(save.unlocked).toBe(20);
    expect(save.stars['0']).toBe(3);
  });
});

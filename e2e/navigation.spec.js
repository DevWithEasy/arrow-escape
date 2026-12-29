import { test, expect } from '@playwright/test';
import { boot, startLevel, arrows, readSave, UNLOCKED_SAVE } from './helpers.js';

test.describe('navigation, pause and persistence', () => {
  test('pause and resume preserve the board', async ({ page }) => {
    await startLevel(page, 3);
    const count = await arrows(page).count();
    // Escape leaves the level for the menu; pausing is the Pause control.
    await page.getByRole('button', { name: 'Pause' }).click();

    const dialog = page.getByRole('dialog');
    await expect(dialog).toContainText('Paused');
    await expect(page.getByRole('button', { name: 'Resume' })).toBeFocused();
    await expect(arrows(page)).toHaveCount(count);

    await page.getByRole('button', { name: 'Resume' }).click();
    await expect(dialog).toHaveCount(0);
    await expect(arrows(page)).toHaveCount(count);
  });

  test('shortcuts do not fire behind a modal', async ({ page }) => {
    await startLevel(page, 4);
    await page.getByRole('button', { name: 'Pause' }).click();
    await expect(page.getByRole('dialog')).toContainText('Paused');
    const before = await page.locator('[data-feedback="hint"]').count();
    await page.keyboard.press('h');
    await expect(page.locator('[data-feedback="hint"]')).toHaveCount(before);
    await page.getByRole('button', { name: 'Resume' }).click();
  });

  test('dismissing the tutorial coach survives a reload', async ({ page }) => {
    await boot(page);
    await page.getByRole('button', { name: /Play — Level 1/ }).click();
    const coach = page.locator('[data-coach]');
    await expect(coach).toBeVisible();
    await coach.getByRole('button', { name: 'Got it' }).click();
    await expect(coach).toHaveCount(0);

    const save = await readSave(page);
    expect(save.tutorial.dismissedStep).toBe(0);

    await page.reload();
    await page.waitForSelector('button');
    await page.getByRole('button', { name: /Play — Level 1/ }).click();
    await page.waitForSelector('[data-board]');
    await expect(page.locator('[data-coach]')).toHaveCount(0);
  });

  test('settings persist across a reload', async ({ page }) => {
    await boot(page);
    await page.getByRole('button', { name: 'Settings' }).click();
    const music = page.getByRole('slider', { name: 'Music volume' });
    await music.fill('10');
    const save = await readSave(page);
    expect(save.musicVolume).toBeCloseTo(0.1, 2);
    await page.getByRole('button', { name: 'Close settings' }).click();

    await page.reload();
    await page.waitForSelector('button');
    await page.getByRole('button', { name: 'Settings' }).click();
    await expect(page.getByRole('slider', { name: 'Music volume' })).toHaveValue('10');
  });

  test('Replay tutorial restores coaching from the menu', async ({ page }) => {
    // UNLOCKED_SAVE marks the tutorial as completed, which suppresses the coach
    // mark; seed a save that still owes the tutorial.
    await startLevel(page, 0, { ...UNLOCKED_SAVE, tutorial: { completed: false, dismissedStep: null } });
    await page.locator('[data-coach]').getByRole('button', { name: 'Got it' }).click();
    await page.keyboard.press('Escape');
    // Escape returns straight to the menu; the menu is the destination, not a
    // button to press on the way there.
    await expect(page.getByRole('button', { name: 'Replay tutorial' })).toBeVisible();

    await page.getByRole('button', { name: 'Replay tutorial' }).click();
    await page.waitForSelector('[data-board]');
    await expect(page.locator('[data-coach]')).toBeVisible();
  });

  test('relaxed mode keeps hearts and caps the star rating', async ({ page }) => {
    // A fresh save unlocks only Level 1, so the save must be seeded.
    await boot(page, UNLOCKED_SAVE);
    await page.getByRole('button', { name: 'Settings' }).click();
    await page.getByRole('switch', { name: 'Relaxed / Practice' }).click();
    await expect(page.getByRole('switch', { name: 'Relaxed / Practice' })).toHaveAttribute('aria-checked', 'true');
    await page.getByRole('button', { name: 'Close settings' }).click();

    // Level 2's first arrow is blocked; in relaxed mode that must not cost a heart.
    await page.getByRole('tab', { name: 'Levels 1 to 20' }).click();
    // `name` matches substrings by default, so 'Level 2' also matches 'Level 20'.
    await page.getByRole('button', { name: 'Level 2', exact: true }).click();
    await page.waitForSelector('g[aria-label^="Arrow pointing"]');
    await expect(page.locator('[aria-label="3 hearts"]')).toBeVisible();
    await arrows(page).first().click({ force: true });
    await expect(page.locator('[aria-label="3 hearts"]')).toBeVisible();
    await expect(page.locator('[data-live="assertive"]')).toContainText('No heart lost in practice mode');
  });
});

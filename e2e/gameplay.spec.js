import { test, expect } from '@playwright/test';
import { startLevel, arrows } from './helpers.js';

test.describe('core gameplay', () => {
  test('a blocked tap costs a heart and announces it', async ({ page }) => {
    await startLevel(page, 1); // Level 2: arrow 1 is blocked, arrow 2 is free
    await expect(page.locator('[aria-label="3 hearts"]')).toBeVisible();

    await arrows(page).first().click({ force: true });
    await expect(page.locator('[aria-label="2 hearts"]')).toBeVisible();
    await expect(page.locator('[data-live="assertive"]')).toContainText('Wrong tap. 2 hearts left.');
    // The collision marker is a shape, not only a colour change.
    await expect(page.locator('[data-feedback="blocked"]')).toBeVisible();
  });

  test('a free arrow slides out and can be undone', async ({ page }) => {
    await startLevel(page, 1);
    const before = await arrows(page).count();
    expect(before).toBeGreaterThan(0);

    // The last arrow of Level 2 is the free one (solution order 2 then 1).
    await arrows(page).last().click({ force: true });
    await expect(arrows(page)).toHaveCount(before - 1);

    const undo = page.getByRole('button', { name: 'Undo last move' });
    await expect(undo).toBeVisible();
    await undo.click();
    await expect(arrows(page)).toHaveCount(before);
    // Undo is single-use per level.
    await expect(page.getByRole('button', { name: 'Undo last move' })).toHaveCount(0);
  });

  test('Hint reveals a shape marker and spends a charge', async ({ page }) => {
    await startLevel(page, 4); // Level 5 is the Hint lesson
    const hint = page.getByRole('button', { name: /^Hint, \d+ remaining$/ });
    await expect(hint).toHaveAttribute('aria-label', 'Hint, 5 remaining');
    await hint.click();
    await expect(page.locator('[data-feedback="hint"]')).toBeVisible();
    await expect(page.locator('[data-live="polite"]')).toContainText('Hint shown on an arrow.');
    await expect(hint).toHaveAttribute('aria-label', 'Hint, 4 remaining');
  });

  test('Eraser arms, removes any arrow, and spends a charge', async ({ page }) => {
    await startLevel(page, 5); // Level 6 is the Eraser lesson
    const eraser = page.getByRole('button', { name: /^Eraser, \d+ remaining$/ });
    await expect(eraser).toHaveAttribute('aria-label', 'Eraser, 3 remaining');

    await eraser.click();
    await expect(page.locator('[data-live="polite"]')).toContainText('Eraser ready.');
    const before = await arrows(page).count();
    await arrows(page).first().click({ force: true });
    await expect(arrows(page)).toHaveCount(before - 1);
    await expect(eraser).toHaveAttribute('aria-label', 'Eraser, 2 remaining');
  });

  test('Escape cancels Eraser mode without spending a charge', async ({ page }) => {
    await startLevel(page, 5);
    const eraser = page.getByRole('button', { name: /^Eraser, \d+ remaining$/ });
    await eraser.click();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('status').filter({ hasText: 'Eraser cancelled' })).toBeVisible();
    await expect(eraser).toHaveAttribute('aria-label', 'Eraser, 3 remaining');
  });

  test('keyboard shortcuts drive the board without a pointer', async ({ page }) => {
    await startLevel(page, 4);
    const hint = page.getByRole('button', { name: /^Hint, \d+ remaining$/ });
    await page.keyboard.press('h');
    await expect(page.locator('[data-feedback="hint"]')).toBeVisible();
    await expect(hint).toHaveAttribute('aria-label', 'Hint, 4 remaining');

    await page.keyboard.press('g');
    await expect(page.getByRole('button', { name: /Guide/ })).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('g');
    await expect(page.getByRole('button', { name: /Guide/ })).toHaveAttribute('aria-pressed', 'false');
  });
});

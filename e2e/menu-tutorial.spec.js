import { test, expect } from '@playwright/test';
import { boot, arrows } from './helpers.js';

test.describe('menu and tutorial', () => {
  test.beforeEach(async ({ page }) => {
    await boot(page);
  });

  test('the menu shows the brand, play action and level selector', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Arrow Escape' })).toBeVisible();
    await expect(page.getByRole('button', { name: /Play — Level 1/ })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Endless' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Replay tutorial' })).toBeVisible();
    await expect(page.getByText('Total stars')).toBeVisible();
  });

  test('level tabs expose the ARIA tabs pattern and respond to arrow keys', async ({ page }) => {
    const tablist = page.getByRole('tablist', { name: 'Level tiers' });
    await expect(tablist).toBeVisible();
    const tabs = tablist.getByRole('tab');
    await expect(tabs).toHaveCount(5);
    await expect(tabs.first()).toHaveAttribute('aria-selected', 'true');
    await expect(tabs.first()).toHaveAttribute('aria-controls', 'tier-panel');
    await expect(tabs.nth(1)).toHaveAttribute('tabindex', '-1');

    await tabs.first().focus();
    await page.keyboard.press('ArrowRight');
    await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('End');
    await expect(tabs.nth(4)).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('Home');
    await expect(tabs.first()).toHaveAttribute('aria-selected', 'true');
  });

  test('campaign Level 1 opens as a dense 20-26 arrow puzzle without the tutorial coach', async ({ page }) => {
    await page.getByRole('button', { name: /Play — Level 1/ }).click();
    await page.waitForSelector('g[aria-label^="Arrow pointing"]');
    const count = await arrows(page).count();
    expect(count).toBeGreaterThanOrEqual(20);
    expect(count).toBeLessThanOrEqual(26);
    await expect(page.locator('[data-coach]')).toHaveCount(0);
  });

  test('starting the optional tutorial shows objective coaching that can be dismissed', async ({ page }) => {
    await page.getByRole('button', { name: 'Replay tutorial' }).click();
    const coach = page.locator('[data-coach]');
    await expect(coach).toBeVisible();
    await expect(coach).toContainText('Exit one free arrow');
    await expect(coach.getByRole('button', { name: 'Got it' })).toBeVisible();

    await coach.getByRole('button', { name: 'Got it' }).click();
    await expect(coach).toHaveCount(0);
  });

  test('the first tutorial lesson has exactly one free arrow and clears in one tap', async ({ page }) => {
    await page.getByRole('button', { name: 'Replay tutorial' }).click();
    await page.waitForSelector('g[aria-label^="Arrow pointing"]');
    await expect(arrows(page)).toHaveCount(1);
    await arrows(page).first().click({ force: true });
    await expect(page.getByRole('dialog')).toContainText('Level Complete');
  });

  test('the live regions exist for screen-reader users', async ({ page }) => {
    await page.getByRole('button', { name: /Play — Level 1/ }).click();
    await page.waitForSelector('[data-board]');
    await expect(page.locator('[data-live="polite"]')).toHaveAttribute('aria-live', 'polite');
    await expect(page.locator('[data-live="assertive"]')).toHaveAttribute('aria-live', 'assertive');
  });
});

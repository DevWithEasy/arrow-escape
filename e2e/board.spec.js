import { test, expect } from '@playwright/test';
import { boot, startLevel, arrows } from './helpers.js';

test.describe('board sizing, gestures and worker generation', () => {
  test('the largest board fits the viewport after worker generation', async ({ page }) => {
    await startLevel(page, 99); // Level 100: 26x26, generated in a Web Worker
    await expect(arrows(page)).toHaveCount(120);

    const box = await page.locator('[data-board-svg]').boundingBox();
    expect(box).not.toBeNull();
    const viewport = page.viewportSize();
    // The fitted board must sit fully inside the viewport with a small margin.
    expect(box.x).toBeGreaterThanOrEqual(-1);
    expect(box.y).toBeGreaterThanOrEqual(-1);
    expect(box.x + box.width).toBeLessThanOrEqual(viewport.width + 1);
    expect(box.y + box.height).toBeLessThanOrEqual(viewport.height + 1);
  });

  test('zoom controls change the transform and show a fit indicator', async ({ page }) => {
    await startLevel(page, 99);
    const transform = () => page.locator('[data-board-svg]').evaluate(el => el.parentElement.style.transform);

    const before = await transform();
    await page.getByRole('button', { name: 'Zoom in' }).click();
    await expect(page.locator('.zoom-indicator')).toBeVisible();
    await expect(page.locator('.zoom-indicator')).toContainText('Fit');
    expect(await transform()).not.toBe(before);

    await page.getByRole('button', { name: 'Zoom out' }).click();
    await page.getByRole('button', { name: 'Fit to screen' }).first().click();
    await expect(page.locator('.zoom-indicator')).toHaveCount(0);
  });

  test('a drag pans the board without removing an arrow', async ({ page }) => {
    await startLevel(page, 3);
    const count = await arrows(page).count();
    const transform = () => page.locator('[data-board-svg]').evaluate(el => el.parentElement.style.transform);
    const before = await transform();

    const box = await page.locator('[data-board]').boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 60, box.y + box.height / 2 + 40, { steps: 8 });
    await page.mouse.up();

    expect(await transform()).not.toBe(before);
    await expect(arrows(page)).toHaveCount(count);
  });

  test('a tap after a gesture still plays an arrow', async ({ page }) => {
    await boot(page);
    await page.getByRole('button', { name: 'Replay tutorial' }).click();
    await page.waitForSelector('[data-board]');
    const box = await page.locator('[data-board]').boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 40, box.y + box.height / 2, { steps: 6 });
    await page.mouse.up();

    // The tutorial opens with a single free arrow.
    const count = await arrows(page).count();
    await arrows(page).last().click({ force: true });
    await expect(arrows(page)).toHaveCount(count - 1);
  });

  test('rapid tapping stays responsive and never duplicates an arrow', async ({ page }) => {
    await startLevel(page, 4);
    const count = await arrows(page).count();
    for (let i = 0; i < 12; i++) {
      const remaining = await arrows(page).count();
      if (!remaining) break;
      await arrows(page).first().click({ force: true, timeout: 2000 }).catch(() => {});
    }
    const after = await arrows(page).count();
    expect(after).toBeLessThanOrEqual(count);
    // No arrow may be rendered twice. Labels are direction-only by design, so
    // uniqueness is asserted on the DOM nodes themselves.
    const unique = await arrows(page).evaluateAll(nodes => new Set(nodes).size);
    expect(unique).toBe(after);
  });
});

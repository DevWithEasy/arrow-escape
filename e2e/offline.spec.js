import { test, expect } from '@playwright/test';
import { boot, arrows } from './helpers.js';

test.describe('offline and service worker', () => {
  test('the service worker activates and the app boots offline', async ({ page, context }) => {
    await boot(page);
    // Wait for the service worker to control the page before going offline.
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });

    await context.setOffline(true);
    await page.reload({ waitUntil: 'domcontentloaded' });

    await expect(page.getByRole('heading', { name: 'Arrow Escape' })).toBeVisible();
    await expect(page.getByRole('button', { name: /Play — Level/ })).toBeVisible();
  });

  test('a level still generates and plays offline', async ({ page, context }) => {
    await boot(page);
    await page.evaluate(async () => { await navigator.serviceWorker.ready; });
    await context.setOffline(true);

    await page.getByRole('button', { name: 'Replay tutorial' }).click();
    await page.waitForSelector('g[aria-label^="Arrow pointing"]', { timeout: 30_000 });
    await expect(arrows(page)).toHaveCount(1);
    await arrows(page).first().click({ force: true });
    await expect(page.getByRole('dialog')).toContainText('Level Complete');
  });

  test('the precache lists the worker chunk and the app shell', async ({ page }) => {
    await boot(page);
    await page.evaluate(async () => { await navigator.serviceWorker.ready; });
    const cacheNames = await page.evaluate(async () => {
      const names = await caches.keys();
      const urls = [];
      for (const name of names) {
        const cache = await caches.open(name);
        const requests = await cache.keys();
        urls.push(...requests.map(request => new URL(request.url).pathname));
      }
      return urls;
    });
    expect(cacheNames.some(path => path.endsWith('index.html') || path === '/')).toBe(true);
    expect(cacheNames.some(path => path.includes('levelGenerator.worker'))).toBe(true);
    expect(cacheNames.some(path => path.endsWith('.css'))).toBe(true);
    expect(cacheNames.some(path => path.endsWith('manifest.json'))).toBe(true);
  });
});

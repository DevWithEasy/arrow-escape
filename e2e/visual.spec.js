import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { boot, startLevel } from './helpers.js';

/**
 * Structural visual checks plus screenshot artefacts for human review.
 *
 * Pixel baselines are deliberately NOT committed: the first CI run produces
 * them, and the screenshots below are uploaded as artefacts so a reviewer can
 * confirm the identity without a brittle image diff.
 */
const SHOTS = 'test-results/screenshots';

test.beforeAll(() => {
  mkdirSync(SHOTS, { recursive: true });
});

test('design tokens drive the rendered theme', async ({ page }) => {
  await boot(page);
  const bodyBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  // --surface-canvas is #f8fafc
  expect(bodyBg).toBe('rgb(248, 250, 252)');

  const accent = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--accent').trim());
  expect(accent).toBe('#4338ca');

  await page.screenshot({ path: `${SHOTS}/menu.png`, fullPage: true });
});

test('high contrast mode restyles the board and chrome', async ({ page }) => {
  await boot(page);
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('switch', { name: 'High contrast' }).click();
  await page.getByRole('button', { name: 'Close settings' }).click();

  const ink = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--ink-strong').trim());
  expect(ink).toBe('#000000');

  await page.getByRole('button', { name: /Play — Level 1/ }).click();
  await page.waitForSelector('[data-board]');
  await page.screenshot({ path: `${SHOTS}/game-high-contrast.png` });
});

test('chapter themes change the board background', async ({ page }) => {
  await startLevel(page, 0); // Tutorial chapter
  const tutorialBg = await page.locator('[data-board]').evaluate(el => getComputedStyle(el).backgroundImage);
  expect(tutorialBg).toContain('gradient');
  await page.screenshot({ path: `${SHOTS}/chapter-tutorial.png` });

  await startLevel(page, 40); // River chapter
  const riverBg = await page.locator('[data-board]').evaluate(el => getComputedStyle(el).backgroundImage);
  expect(riverBg).toContain('gradient');
  expect(riverBg).not.toBe(tutorialBg);
  await page.screenshot({ path: `${SHOTS}/chapter-river.png` });

  await startLevel(page, 99); // Legend chapter (dark)
  const legendBg = await page.locator('[data-board]').evaluate(el => getComputedStyle(el).backgroundImage);
  expect(legendBg).not.toBe(riverBg);
  await page.screenshot({ path: `${SHOTS}/chapter-legend.png` });
});

test('every interactive control meets the 44px touch target', async ({ page }) => {
  await boot(page);
  const undersized = await page.evaluate(() => {
    const out = [];
    for (const element of document.querySelectorAll('button, [role="button"], input[type="range"]')) {
      const rect = element.getBoundingClientRect();
      if (!rect.width || !rect.height) continue; // hidden controls are irrelevant
      if (rect.height < 43.5 || rect.width < 43.5) {
        out.push(`${element.tagName}:${(element.getAttribute('aria-label') || element.textContent || '').trim().slice(0, 40)}=${Math.round(rect.width)}x${Math.round(rect.height)}`);
      }
    }
    return out;
  });
  expect(undersized).toEqual([]);
});

test('reduced motion removes decorative loops', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await startLevel(page, 4);
  const animations = await page.evaluate(() => {
    const running = [];
    for (const element of document.querySelectorAll('*')) {
      const style = getComputedStyle(element);
      if (style.animationName !== 'none' && style.animationIterationCount !== '1') {
        running.push(`${element.className?.baseVal || element.className}:${style.animationName}`);
      }
    }
    return running;
  });
  expect(animations).toEqual([]);
  await page.screenshot({ path: `${SHOTS}/reduced-motion.png` });
});

test('text scales with the browser font size setting', async ({ page }) => {
  await boot(page);
  const base = await page.evaluate(() => parseFloat(getComputedStyle(document.body).fontSize));
  await page.addStyleTag({ content: 'html { font-size: 20px !important; }' });
  const scaled = await page.evaluate(() => parseFloat(getComputedStyle(document.body).fontSize));
  expect(scaled).toBeGreaterThan(base);
});

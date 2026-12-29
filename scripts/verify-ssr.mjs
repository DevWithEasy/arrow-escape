import assert from 'node:assert/strict';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { createServer } from 'vite';

const server = await createServer({
  server: { middlewareMode: true },
  appType: 'custom',
  logLevel: 'error',
});

const normalizeHtml = html => html.replace(/<!-- -->/g, '');

try {
  const { default: App } = await server.ssrLoadModule('/src/App.jsx');
  const html = normalizeHtml(renderToString(React.createElement(App)));
  assert.match(html, /Arrow Escape/);
  assert.match(html, /aria-label="Free Gift"/);
  assert.match(html, /Levels/);
  assert.match(html, /Total stars/);
  assert.match(html, /Replay tutorial/);
  assert.match(html, /1–20/);
  assert.match(html, /grid-cols-5/);
  // Daily Challenge is a first-class menu entry, not a hidden mode.
  assert.match(html, /Daily Challenge/);
  assert.match(html, /Play today/);

  const { default: ErrorBoundary, ErrorFallback } = await server.ssrLoadModule('/src/components/ErrorBoundary.jsx');
  const boundaryHtml = renderToString(React.createElement(ErrorBoundary, null, React.createElement('div', null, 'App child')));
  assert.match(boundaryHtml, /App child/);
  const fallbackHtml = renderToString(React.createElement(ErrorFallback, { onReload: () => {} }));
  assert.match(fallbackHtml, /role="alert"/);
  assert.match(fallbackHtml, /Something went wrong/);
  assert.match(fallbackHtml, /Reload Arrow Escape/);
  // Bengali locale renders Bengali copy, not an English fallback or a raw key.
  const bnFallbackHtml = renderToString(React.createElement(ErrorFallback, { onReload: () => {}, locale: 'bn' }));
  assert.match(bnFallbackHtml, /কিছু ভুল হয়েছে/);
  assert.doesNotMatch(bnFallbackHtml, /Something went wrong/);
  assert.doesNotMatch(bnFallbackHtml, /error\.title/);
  // A crash must say what broke. The detail is collapsed by default so it does
  // not alarm a player, but it is present so a report can be filed without
  // opening DevTools.
  assert.doesNotMatch(fallbackHtml, /<details/, 'no detail means no details element');
  const detailedHtml = renderToString(
    React.createElement(ErrorFallback, { onReload: () => {}, detail: 'Cannot read properties of undefined' }),
  );
  assert.match(detailedHtml, /<details/);
  assert.match(detailedHtml, /Cannot read properties of undefined/);
  assert.match(detailedHtml, /Technical details/);
  assert.match(detailedHtml, /no saved progress/);
  // The Bengali crash screen labels the same disclosure in Bengali.
  const bnDetailedHtml = renderToString(
    React.createElement(ErrorFallback, { onReload: () => {}, locale: 'bn', detail: 'কোনো ত্রুটি' }),
  );
  assert.match(bnDetailedHtml, /প্রযুক্তিগত বিবরণ/);
  assert.match(bnDetailedHtml, /কোনো ত্রুটি/);

  const { ArrowShape, ArrowSparkles, ExitingArrow, CoachMark } = await server.ssrLoadModule('/src/components/ArrowShape.jsx');
  const arrow = { id: 1, cells: [[0, 0], [0, 1]], dir: 3, color: '#3b82f6' };
  const arrowHtml = renderToString(React.createElement('svg', null,
    React.createElement(ArrowShape, { arrow, color: arrow.color, onSelect: () => {} }),
  ));
  assert.match(arrowHtml, /role="button"/);
  assert.match(arrowHtml, /Arrow pointing right/);

  const sparkleHtml = renderToString(React.createElement('svg', null,
    React.createElement(ArrowSparkles, { arrow, mode: 'erase' }),
  ));
  assert.match(sparkleHtml, /arrow-sparkles/);
  assert.equal((sparkleHtml.match(/class="arrow-sparkle"/g) || []).length, 6);
  const eraseHtml = renderToString(React.createElement('svg', null,
    React.createElement(ExitingArrow, { arrow, dx: 0, dy: 0, mode: 'erase' }),
  ));
  assert.match(eraseHtml, /animate-erase/);
  assert.match(eraseHtml, /arrow-sparkles/);
  const coachHtml = renderToString(React.createElement('svg', null,
    React.createElement(CoachMark, { arrow }),
  ));
  assert.match(coachHtml, /coach-ring/);
  assert.match(arrowHtml, /vector-effect="non-scaling-stroke"/);

  const { RescueCage } = await server.ssrLoadModule('/src/components/GameBoard.jsx');
  const cageHtml = renderToString(React.createElement('svg', null,
    React.createElement(RescueCage, {
      cage: { r0: 1, c0: 1, r1: 3, c1: 3 },
      animal: 'sheep',
      isComplete: false,
    }),
  ));
  assert.match(cageHtml, /<rect/);
  assert.match(cageHtml, /animate-bob/);
  assert.match(cageHtml, /rescue-cage-bars/);

  const openedCageHtml = renderToString(React.createElement('svg', null,
    React.createElement(RescueCage, {
      cage: { r0: 1, c0: 1, r1: 3, c1: 3 },
      animal: 'sheep',
      isComplete: true,
    }),
  ));
  assert.match(openedCageHtml, /rescue-cage is-complete/);
  assert.match(openedCageHtml, /rescue-cage-bars/);

  const { GenerationLoader } = await server.ssrLoadModule('/src/components/GenerationLoader.jsx');
  const loaderHtml = normalizeHtml(renderToString(React.createElement(GenerationLoader, { label: 'Level 100', showSpinner: true, onCancel: () => {} })));
  assert.match(loaderHtml, /Preparing Level 100/);
  assert.match(loaderHtml, /Back to menu/);
  assert.match(loaderHtml, /animate-spin/);
  assert.match(loaderHtml, /aria-busy="true"/);

  // Phase 4: chapter theming and independent audio volumes.
  const { getChapter, CHAPTERS } = await server.ssrLoadModule('/src/game/chapters.js');
  const legendChapter = getChapter(99);
  assert.equal(legendChapter.id, 'legend');
  const themedLoader = normalizeHtml(renderToString(React.createElement(GenerationLoader, {
    label: 'Level 100', showSpinner: false, onCancel: () => {}, chapter: legendChapter,
  })));
  assert.match(themedLoader, /chapter-legend/, 'the loader should adopt the active chapter theme');
  assert.match(themedLoader, /Legend/, 'the loader should name the active chapter');

  const { MenuScreen } = await server.ssrLoadModule('/src/components/MenuScreen.jsx');
  const menuHtml = normalizeHtml(renderToString(React.createElement(MenuScreen, {
    save: { unlocked: 0, stars: {}, powerups: { hint: 1, eraser: 1, wand: 1 }, sound: true, lastPlayed: 0 },
    clock: Date.now(), onStartLevel: () => {}, onReplayTutorial: () => {}, onStartEndless: () => {},
    onClaimGift: () => {}, onToggleSound: () => {}, onToggleSetting: () => {}, onSetVolume: () => {},
    onReset: () => false, toast: null,
  })));
  assert.match(menuHtml, /Starter · First Escape/, 'the level selector should name the visible chapter');
  assert.match(menuHtml, /Total stars/);
  assert.equal(CHAPTERS.length, 6);

  const { ZoomControls } = await server.ssrLoadModule('/src/components/ZoomControls.jsx');
  const zoomProps = {
    onZoomIn: () => {}, onZoomOut: () => {}, onFit: () => {},
  };
  const zoomedHtml = normalizeHtml(renderToString(React.createElement(ZoomControls, {
    ...zoomProps, zoomedIn: true, zoomPercent: 180,
  })));
  assert.match(zoomedHtml, /Zoom 180% · Fit/);
  assert.match(zoomedHtml, /aria-label="Zoomed in — tap to fit board"/);
  assert.match(zoomedHtml, /aria-label="Fit to screen"/);
  const fittedHtml = renderToString(React.createElement(ZoomControls, {
    ...zoomProps, zoomedIn: false, zoomPercent: 100,
  }));
  assert.doesNotMatch(fittedHtml, /Zoomed in/);

  const { GameHud } = await server.ssrLoadModule('/src/components/GameHud.jsx');
  const hudHtml = normalizeHtml(renderToString(React.createElement(GameHud, {
    mode: 'levels', endlessN: 1, levelIndex: 0, hearts: 3, score: 100, sound: true,
    onPause: () => {}, onToggleSound: () => {}, onRestart: () => {}, onFit: () => {},
    cleared: 1, totalArrows: 4, progress: 0.25, moves: 1, levelLabel: 'Tutorial', eraserMode: false,
  })));
  assert.ok(hudHtml.includes('Level 1'));
  assert.ok(hudHtml.includes('1/4 arrows'));
  assert.ok(hudHtml.includes('Tutorial'));

  const { GameModals } = await server.ssrLoadModule('/src/components/Modals.jsx');
  const modalProps = {
    confetti: false, revived: false, animal: null, hearts: 3, score: 100, moves: 1,
    bestScore: 100, winReward: false, mode: 'levels', endlessN: 1, levelIndex: 0,
    onResume: () => {}, onRestart: () => {}, onMenu: () => {}, onRevive: () => {}, onNextLevel: () => {},
    save: { sound: true, haptics: false, highContrast: true, relaxed: true },
    onToggleSound: () => {}, onToggleHaptics: () => {}, onToggleHighContrast: () => {}, onToggleRelaxed: () => {}, onReset: () => {},
  };
  const pauseHtml = normalizeHtml(renderToString(React.createElement(GameModals, { ...modalProps, modal: 'pause' })));
  assert.match(pauseHtml, /Paused/);
  assert.match(pauseHtml, /Resume/);
  assert.match(pauseHtml, /Restart Level/);
  // The pause sheet stays a pause sheet: settings live in the menu's gear dialog,
  // not behind the in-game back control.
  assert.doesNotMatch(pauseHtml, /Settings/);
  assert.doesNotMatch(pauseHtml, /Music volume/);
  assert.doesNotMatch(pauseHtml, /type="range"/);
  assert.doesNotMatch(pauseHtml, /Reset progress/);
  assert.doesNotMatch(pauseHtml, /privacy/i);
  // Settings still render every control where they belong: the menu dialog.
  const { SettingsPanel } = await server.ssrLoadModule('/src/components/SettingsPanel.jsx');
  const settingsHtml = normalizeHtml(renderToString(React.createElement(SettingsPanel, {
    save: { sound: true, haptics: false, highContrast: true, relaxed: true, locale: 'en' },
    locale: 'en',
    onSetLocale: () => {}, onToggleSound: () => {}, onToggleHaptics: () => {}, onToggleMonochrome: () => {},
    onToggleHighContrast: () => {}, onToggleRelaxed: () => {}, onSetVolume: () => {}, onReset: () => {},
    onToggleConsent: () => {}, onExportSave: () => {}, onDeleteCloud: () => {},
  })));
  assert.match(settingsHtml, /Settings/);
  assert.match(settingsHtml, /Language/);
  assert.match(settingsHtml, /Haptics/);
  assert.match(settingsHtml, /High contrast/);
  assert.match(settingsHtml, /Relaxed \/ Practice/);
  assert.match(settingsHtml, /Music volume/);
  assert.match(settingsHtml, /Sound effects volume/);
  assert.match(settingsHtml, /type="range"/);
  assert.match(settingsHtml, /aria-valuetext="35 percent"/);
  assert.match(settingsHtml, /Reset progress/);
  assert.match(settingsHtml, /aria-checked="true"/);
  assert.match(settingsHtml, /privacy/i);
  const completeHtml = normalizeHtml(renderToString(React.createElement(GameModals, {
    ...modalProps, modal: 'complete', animal: 'sheep', winReward: true, levelIndex: 4,
  })));
  assert.ok(completeHtml.includes('Animal Rescued'));
  assert.ok(completeHtml.includes('Milestone reward: +1 Hint'));
  assert.ok(completeHtml.includes('Next Level (6)'));
  assert.match(completeHtml, /Practice result/);
  assert.match(completeHtml, /max 1 star/);
  assert.match(completeHtml, /Practice score not recorded/);
  assert.equal((completeHtml.match(/data-earned="true"/g) || []).length, 1, 'relaxed completion should display only one earned star');

  console.log('Verified SSR error boundary, menu/selector, generation loader, arrow/sparkle/coach, rescue-cage, zoom/Fit, settings, HUD, and modal rendering.');
} finally {
  await server.close();
}

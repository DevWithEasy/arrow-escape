import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { createServer } from 'vite';

const dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>', { url: 'http://localhost/' });
const { window } = dom;

class ResizeObserverMock {
  constructor(callback) { this.callback = callback; }
  observe() { this.callback([{ contentRect: { width: 800, height: 600 } }]); }
  disconnect() {}
}

const matchMedia = query => ({
  matches: false,
  media: query,
  addEventListener() {}, removeEventListener() {},
  addListener() {}, removeListener() {},
});
window.ResizeObserver = ResizeObserverMock;
window.matchMedia = matchMedia;
window.requestAnimationFrame = callback => setTimeout(() => callback(Date.now()), 0);
window.cancelAnimationFrame = id => clearTimeout(id);
window.confirm = () => true;
let visibilityState = 'visible';
Object.defineProperty(window.document, 'visibilityState', {
  configurable: true,
  get: () => visibilityState,
});
if (window.SVGElement) {
  window.SVGElement.prototype.getTotalLength = () => 100;
  window.SVGElement.prototype.beginElement = () => {};
}

for (const [key, value] of Object.entries({
  window, document: window.document, navigator: window.navigator, localStorage: window.localStorage,
  HTMLElement: window.HTMLElement, Element: window.Element, Node: window.Node,
  Event: window.Event, MouseEvent: window.MouseEvent, KeyboardEvent: window.KeyboardEvent,
  ResizeObserver: ResizeObserverMock, matchMedia, requestAnimationFrame: window.requestAnimationFrame,
  cancelAnimationFrame: window.cancelAnimationFrame, getComputedStyle: window.getComputedStyle,
  MutationObserver: window.MutationObserver, self: window,
})) {
  Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
let root;
let act;

try {
  const react = await import('react');
  const React = react.default;
  act = react.act;
  const { createRoot } = await import('react-dom/client');
  const { default: App } = await server.ssrLoadModule('/src/App.jsx');
  const generator = await server.ssrLoadModule('/src/game/generator.js');
  const level = generator.generateLevel(generator.LEVELS[0]);
  assert.ok(level.solvable);
  assert.ok(level.arrows.length >= 10 && level.arrows.length <= 15, `campaign Level 1 should open with 10-15 arrows, got ${level.arrows.length}`);
  const freeArrow = generator.findFreeArrows(level.arrows, level.size, { cage: level.cage })[0];
  assert.ok(freeArrow, 'Level 1 must have a guaranteed-free arrow');
  const freeIndex = level.arrows.findIndex(arrow => arrow.id === freeArrow.id);

  const flush = async callback => {
    await act(async () => {
      callback?.();
      await new Promise(resolve => setTimeout(resolve, 0));
    });
  };
  const click = async element => {
    assert.ok(element, 'expected a clickable element');
    await flush(() => element.dispatchEvent(new window.MouseEvent('click', { bubbles: true })));
  };
  const key = async value => {
    await flush(() => window.dispatchEvent(new window.KeyboardEvent('keydown', { key: value, bubbles: true })));
  };
  const button = label => [...document.querySelectorAll('button')].find(element => element.getAttribute('aria-label') === label);
  // `assert.equal` on two DOM nodes builds its failure message with
  // `util.inspect`, which walks the whole jsdom tree and can exhaust memory
  // before the message is ever printed. DOM identity is therefore asserted as
  // a boolean: the failure is still reported, but it costs nothing to build.
  const assertFocused = (element, message) => {
    assert.ok(document.activeElement === element, `${message} (focused: ${document.activeElement?.textContent ?? 'none'})`);
  };
  // The same selector ModalDialog uses to find the wrap points. The last
  // *button* is not necessarily the last focusable element: a link or a
  // checkbox after it changes where Tab wraps.
  const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
  const lastFocusable = dialog => {
    const focusable = [...dialog.querySelectorAll(FOCUSABLE)].filter(element => !element.hidden && element.getAttribute('aria-hidden') !== 'true');
    assert.ok(focusable.length > 0, 'a dialog with no focusable element cannot trap focus');
    return focusable.at(-1);
  };
  const arrows = () => [...document.querySelectorAll('g[aria-label^="Arrow pointing"]')];
  const text = () => document.body.textContent;

  root = createRoot(document.getElementById('root'));
  localStorage.setItem('arrow-escape-save-v1', JSON.stringify({ version: 4, unlocked: 9, lastPlayed: 0, coachSeen: false }));
  await flush(() => root.render(React.createElement(App)));
  assert.match(text(), /Arrow Escape/);
  assert.equal(document.querySelectorAll('[role="tab"]').length, 5);

  // Keyboard-only navigation of the level tabs (WAI-ARIA tabs pattern).
  const tablist = document.querySelector('[role="tablist"]');
  const tabs = [...document.querySelectorAll('[role="tab"]')];
  assert.equal(tabs[0].getAttribute('tabindex'), '0', 'the active tab should be in the tab order');
  assert.equal(tabs[1].getAttribute('tabindex'), '-1', 'inactive tabs should leave the tab order');
  assert.equal(tabs[0].getAttribute('aria-controls'), 'tier-panel');
  assert.equal(document.querySelector('#tier-panel').getAttribute('aria-labelledby'), 'tier-tab-0');
  tabs[0].focus();
  await flush(() => tablist.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true })));
  assert.equal(tabs[1].getAttribute('aria-selected'), 'true', 'ArrowRight should activate the next tab');
  assertFocused(tabs[1], 'ArrowRight should move focus with the active tab');
  await flush(() => tablist.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'End', bubbles: true, cancelable: true })));
  assert.equal(tabs[4].getAttribute('aria-selected'), 'true', 'End should activate the last tab');
  await flush(() => tablist.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Home', bubbles: true, cancelable: true })));
  assert.equal(tabs[0].getAttribute('aria-selected'), 'true', 'Home should activate the first tab');
  assert.match(text(), /Total stars/);

  const settingsButton = button('Settings');
  settingsButton.focus();
  await click(settingsButton);
  assert.match(text(), /Close settings/);
  // Focus must land inside the dialog. The first control is now the language
  // picker, so assert containment rather than a specific label.
  const settingsDialog = document.querySelector('[role="dialog"]');
  assert.ok(settingsDialog, 'settings dialog should be rendered');
  assert.ok(settingsDialog.contains(document.activeElement), 'settings dialog should receive initial focus');
  window.confirm = () => false;
  await click(button('Reset progress'));
  assert.match(text(), /Close settings/, 'cancelling reset should leave settings open and progress untouched');
  window.confirm = () => true;
  const menuHaptics = button('Haptics');
  await click(menuHaptics);
  assert.equal(button('Haptics').getAttribute('aria-checked'), 'false');

  // Independent audio volumes must persist through the real slider controls.
  const moveSlider = async (label, value) => {
    const slider = document.querySelector(`input[aria-label="${label}"]`);
    assert.ok(slider, `settings should expose a ${label} slider`);
    await flush(() => {
      // React installs its own value tracker on inputs, so assign through the
      // native setter or the change event is treated as a no-op.
      const nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
      nativeSetter.call(slider, String(value));
      slider.dispatchEvent(new window.Event('input', { bubbles: true }));
      slider.dispatchEvent(new window.Event('change', { bubbles: true }));
    });
  };
  await moveSlider('Music volume', 60);
  assert.equal(JSON.parse(localStorage.getItem('arrow-escape-save-v1')).musicVolume, 0.6, 'music volume should persist');
  await moveSlider('Sound effects volume', 0);
  assert.equal(JSON.parse(localStorage.getItem('arrow-escape-save-v1')).sfxVolume, 0, 'SFX volume should persist');
  await moveSlider('Music volume', 35);
  await moveSlider('Sound effects volume', 70);
  const closeSettings = [...document.querySelectorAll('button')].find(element => element.textContent === 'Close settings');
  // Start the wrap from the dialog's real last focusable element, not from the
  // last button: the legal links that follow the privacy controls are also
  // focusable, so Tab must wrap from the link, not from the button.
  lastFocusable(settingsDialog).focus();
  await flush(() => document.activeElement.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })));
  // Tab from the last control wraps to the first one in the dialog, which is
  // now the language picker.
  assert.equal(document.activeElement?.getAttribute('role'), 'radio', 'Tab should wrap to the first settings control');
  assert.equal(document.activeElement?.getAttribute('aria-checked'), 'true', 'the active language should be checked');
  await click(closeSettings);
  assertFocused(settingsButton, 'closing settings should restore focus');

  const play = [...document.querySelectorAll('button')].find(element => element.textContent.includes('Play — Level'));
  await click(play);
  assert.match(text(), /Level 1/);
  assert.equal(arrows().length, level.arrows.length);
  assert.ok(arrows().length >= 10, 'campaign Level 1 should be a dense puzzle, not a one-arrow tutorial');
  assert.doesNotMatch(text(), /Exit one free arrow/, 'campaign Level 1 should not show the tutorial coach');

  visibilityState = 'hidden';
  await flush(() => document.dispatchEvent(new window.Event('visibilitychange')));
  assert.match(text(), /Paused/, 'hiding the tab should pause an active level');
  const resumeAfterHidden = [...document.querySelectorAll('button')].find(element => element.textContent === 'Resume');
  await click(resumeAfterHidden);
  visibilityState = 'visible';
  await flush(() => document.dispatchEvent(new window.Event('visibilitychange')));

  // Keyboard-only play: focus an arrow and activate it with Enter.
  const keyboardArrow = arrows()[freeIndex];
  keyboardArrow.focus();
  await flush(() => keyboardArrow.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })));
  assert.equal(arrows().length, level.arrows.length - 1, 'Enter should play a focused arrow');
  assert.match(text(), /1 moves/);

  await click(button('Undo last move'));
  assert.equal(arrows().length, level.arrows.length, 'undo should restore the removed arrow');
  assert.match(text(), /0 moves/);
  assert.match(text(), /★ 0/);
  assert.match(text(), /Last move undone/);
  assert.ok(!button('Undo last move'), 'undo should be consumed after one use');
  await click(arrows()[freeIndex]);
  assert.equal(arrows().length, level.arrows.length - 1, 'the restored arrow should be playable again');
  assert.match(text(), /1 moves/);
  assert.ok(!button('Undo last move'), 'a second undo must not become available in the same level');
  await click(button('Restart'));

  const boardTransform = () => document.querySelector('div[style*="translate"]')?.style.transform || '';
  const beforeZoom = boardTransform();
  await click(button('Zoom in'));
  assert.notEqual(boardTransform(), beforeZoom, 'Zoom in should update the board transform');
  assert.ok(button('Zoomed in — tap to fit board'), 'zoom indicator should appear after zooming in');
  await click(button('Zoomed in — tap to fit board'));
  assert.ok(!button('Zoomed in — tap to fit board'), 'Fit should hide the zoom indicator');

  const guide = button('Guide');
  const guideClass = guide.className;
  await key('g');
  assert.notEqual(button('Guide').className, guideClass, 'G should toggle Guide');
  await key('e');
  assert.match(text(), /Eraser active/);
  await key('Escape');
  assert.doesNotMatch(text(), /Eraser active/);

  const pauseButton = button('Pause');
  pauseButton.focus();
  await click(pauseButton);
  assert.match(text(), /Paused/);
  const dialog = document.querySelector('[role="dialog"]');
  assert.ok(dialog, 'pause dialog should be rendered');
  // The pause sheet is only a pause sheet: no settings panel, sliders or switches.
  assert.doesNotMatch(
    dialog.textContent,
    /Settings|Music volume|Sound effects volume|High contrast|Relaxed \/ Practice|Reset progress/,
    'pause dialog must not embed the settings controls',
  );
  assert.equal(dialog.querySelectorAll('input[type="range"]').length, 0, 'pause dialog must not render volume sliders');
  assert.equal(dialog.querySelectorAll('[role="switch"]').length, 0, 'pause dialog must not render settings switches');
  assert.deepEqual(
    [...dialog.querySelectorAll('button')].map(element => element.textContent),
    ['Resume', 'Restart Level', 'Menu'],
    'pause dialog should offer only Resume, Restart Level and Menu',
  );
  const resumeButton = [...dialog.querySelectorAll('button')].find(element => element.textContent === 'Resume');
  const dialogLastButton = lastFocusable(dialog);
  assertFocused(resumeButton, 'pause dialog should focus Resume');
  dialogLastButton.focus();
  await flush(() => dialogLastButton.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })));
  assertFocused(resumeButton, 'Tab should wrap inside the pause dialog');
  const guideBeforePausedShortcut = button('Guide').className;
  await key('g');
  assert.equal(button('Guide').className, guideBeforePausedShortcut, 'game shortcuts should not run behind a modal');
  await click([...document.querySelectorAll('button')].find(element => element.textContent === 'Resume'));
  assertFocused(pauseButton, 'resuming should restore focus to Pause');

  // Relaxed/Practice is configured in the menu Settings dialog, never in-game.
  await click(pauseButton);
  await click([...document.querySelectorAll('button')].find(element => element.textContent === 'Menu'));
  assert.match(text(), /Arrow Escape/);
  await click(button('Settings'));
  await click(button('Relaxed / Practice'));
  assert.equal(button('Relaxed / Practice').getAttribute('aria-checked'), 'true');
  await click([...document.querySelectorAll('button')].find(element => element.textContent === 'Close settings'));
  await click(button('Level 2'));
  const orderLevel = generator.generateLevel(generator.LEVELS[1]);
  const orderOccupied = generator.buildOccupied(orderLevel.arrows, orderLevel.size);
  const blockedIndex = orderLevel.arrows.findIndex(arrow => !generator.checkRay(arrow, orderOccupied, orderLevel.size, { cage: orderLevel.cage }).free);
  assert.ok(blockedIndex >= 0, 'expected a blocked arrow for practice-mode verification');
  await click(arrows()[blockedIndex]);
  assert.ok(document.querySelector('[aria-label="3 hearts"]'), 'relaxed mode must preserve hearts');
  assert.match(text(), /Relaxed mode — no heart lost/);

  await click(button('Pause'));
  await click([...document.querySelectorAll('button')].find(element => element.textContent === 'Menu'));
  await click(button('Settings'));
  await click(button('Relaxed / Practice'));
  assert.equal(button('Relaxed / Practice').getAttribute('aria-checked'), 'false');
  await click([...document.querySelectorAll('button')].find(element => element.textContent === 'Close settings'));
  assert.match(text(), /Play — Level/);
  assert.doesNotMatch(text(), /Paused/);

  await click(button('Level 2'));
  const fullOccupied = generator.buildOccupied(orderLevel.arrows, orderLevel.size);
  const freshBlockedIndex = orderLevel.arrows.findIndex(arrow => !generator.checkRay(arrow, fullOccupied, orderLevel.size, { cage: orderLevel.cage }).free);
  assert.ok(freshBlockedIndex >= 0);
  await click(arrows()[freshBlockedIndex]);
  assert.ok(document.querySelector('[aria-label="2 hearts"]'), 'normal blocked tap should cost a heart');
  // Screen-reader feedback for the same event.
  const assertiveRegion = document.querySelector('[data-live="assertive"]');
  assert.match(assertiveRegion.textContent, /Wrong tap\. 2 hearts left\./, 'heart loss should be announced assertively');
  const politeRegion = document.querySelector('[data-live="polite"]');
  const hintButton = [...document.querySelectorAll('button')].find(element => (element.getAttribute('aria-label') || '').startsWith('Hint'));
  assert.ok(hintButton, 'the Hint power-up should be present');
  await click(hintButton);
  assert.match(politeRegion.textContent, /Hint shown on an arrow\./, 'using a hint should be announced politely');
  // Colour-independent hint marker.
  assert.ok(document.querySelector('[data-feedback="hint"]'), 'the hint should render a shape marker, not only a colour change');
  assert.ok(button('Undo last move'));
  await key('u');
  assert.ok(document.querySelector('[aria-label="3 hearts"]'), 'U should restore the heart lost to the last blocked tap');
  assert.equal(arrows().length, orderLevel.arrows.length, 'undo should preserve every arrow after a blocked move');
  await key('Escape');
  const replayTutorial = button('Replay tutorial') || [...document.querySelectorAll('button')].find(element => element.textContent === 'Replay tutorial');
  assert.ok(replayTutorial);
  await click(replayTutorial);
  assert.match(text(), /Tutorial 1\/10/, 'the optional tutorial should be labelled as its own mode');
  assert.match(text(), /Exit one free arrow/, 'replaying the tutorial should restore contextual coaching');
  await click([...document.querySelectorAll('button')].find(element => element.textContent === 'Got it'));
  assert.doesNotMatch(text(), /Exit one free arrow/, 'Got it should dismiss the tutorial coach');

  // ------------------------------------------------------------------
  // Daily Challenge: the menu entry must start a board that survives a reload.
  // ------------------------------------------------------------------
  await key('Escape');
  assert.match(text(), /Play — Level/, 'Escape should return to the menu');
  const dailyButton = [...document.querySelectorAll('button')].find(element => (element.textContent || '').includes('Daily Challenge'));
  assert.ok(dailyButton, 'the menu must expose the Daily Challenge');
  await click(dailyButton);
  await flush(async () => { await new Promise(resolve => setTimeout(resolve, 50)); });
  assert.match(text(), /Daily ·/, 'the daily board should show its date label');
  const dailyArrows = arrows();
  assert.ok(dailyArrows.length >= 15, `the daily must be a real puzzle, got ${dailyArrows.length} arrows`);
  assert.ok(document.querySelector('[aria-label="3 hearts"]'), 'the daily starts with full hearts');

  // The rendered board must match what dailyLevel() produces for today's date.
  const dailyModule = await server.ssrLoadModule('/src/game/daily.js');
  const expectedDaily = dailyModule.dailyLevel(dailyModule.dailyDate());
  assert.equal(
    dailyArrows.length,
    expectedDaily.arrows.length,
    'the rendered daily board must match dailyLevel() for the same date',
  );

  // Reloading mid-day must reproduce the same board.
  const dailyBefore = dailyArrows.map(element => element.getAttribute('aria-label')).join('|');
  await key('Escape');
  await flush(async () => { await new Promise(resolve => setTimeout(resolve, 20)); });
  await click([...document.querySelectorAll('button')].find(element => (element.textContent || '').includes('Daily Challenge')));
  await flush(async () => { await new Promise(resolve => setTimeout(resolve, 50)); });
  const dailyAfter = arrows().map(element => element.getAttribute('aria-label')).join('|');
  assert.equal(dailyAfter, dailyBefore, 'the same local date must reproduce the same daily board');

  // Losing the last heart must record the day as failed; a Revive continues
  // the same attempt, and a second defeat stands even after a retry.
  const wait = ms => flush(() => new Promise(resolve => setTimeout(resolve, ms)));
  const storedDaily = () => JSON.parse(localStorage.getItem('arrow-escape-save-v1')).daily;
  const byText = label => [...document.querySelectorAll('button')].find(element => element.textContent.includes(label));
  const freeDaily = new Set(generator.findFreeArrows(expectedDaily.arrows, expectedDaily.size, { cage: expectedDaily.cage }).map(arrow => arrow.id));
  const blockedDaily = expectedDaily.arrows.findIndex(arrow => !freeDaily.has(arrow.id));
  const loseHearts = async count => {
    for (let i = 0; i < count; i++) await click(arrows()[blockedDaily]);
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 800)); });
  };
  const dailyDay = dailyModule.dailyDate();
  const dailyUntouched = storedDaily();
  await loseHearts(3);
  assert.match(text(), /Only today's first attempt counts/, 'the dialog must explain that a retry does not count');
  assert.equal(storedDaily().history[dailyDay]?.cleared, false, 'a daily defeat must be recorded');
  assert.equal(storedDaily().streak, 0, 'a daily defeat must reset the streak');
  await click(byText('Revive'));
  assert.deepEqual(storedDaily(), dailyUntouched, 'a Revive must reopen the same attempt');
  await loseHearts(2);
  assert.equal(storedDaily().history[dailyDay]?.cleared, false, 'a defeat after a Revive must be recorded');
  await click(byText('Retry Level'));
  await wait(50);
  assert.equal(storedDaily().history[dailyDay]?.cleared, false, 'retrying must not erase the defeat');

  // ------------------------------------------------------------------
  // Achievements panel.
  // ------------------------------------------------------------------
  await key('Escape');
  const achievementsButton = button('Achievements');
  assert.ok(achievementsButton, 'the menu must expose the achievements panel');
  await click(achievementsButton);
  assert.match(text(), /Achievement|First Escape/, 'the panel should list the catalogue');
  assert.match(text(), /of 9 unlocked/, 'the panel should summarise progress');
  assert.ok(document.querySelector('[role="dialog"]'), 'the achievements panel should be a dialog');
  const closeAchievements = [...document.querySelectorAll('button')].find(element => element.textContent === 'Close');
  assert.ok(closeAchievements, 'the achievements panel should be closable');
  await click(closeAchievements);
  assert.equal(document.querySelector('[role="dialog"]'), null, 'closing the panel should remove the dialog');

  // ------------------------------------------------------------------
  // Language switch: the UI translates and gameplay state survives.
  // ------------------------------------------------------------------
  const saveBefore = JSON.parse(localStorage.getItem('arrow-escape-save-v1'));
  await click(button('Settings'));
  const bengali = [...document.querySelectorAll('button')].find(element => element.textContent === 'বাংলা');
  assert.ok(bengali, 'the language picker should offer Bengali');
  await click(bengali);
  assert.equal(document.documentElement.lang, 'bn', 'switching language must update the document language');
  assert.match(text(), /অ্যারো এসকেপ/, 'the menu should render Bengali copy');
  assert.doesNotMatch(text(), /Untangle the maze/, 'no English copy should remain on screen');

  const saveAfter = JSON.parse(localStorage.getItem('arrow-escape-save-v1'));
  assert.equal(saveAfter.locale, 'bn', 'the language choice must persist');
  assert.deepEqual(saveAfter.stars, saveBefore.stars, 'switching language must not disturb stars');
  assert.equal(saveAfter.unlocked, saveBefore.unlocked, 'switching language must not disturb unlocks');
  assert.deepEqual(saveAfter.bestScores, saveBefore.bestScores, 'switching language must not disturb best scores');
  assert.deepEqual(saveAfter.powerups, saveBefore.powerups, 'switching language must not disturb power-ups');
  assert.deepEqual(saveAfter.achievements, saveBefore.achievements, 'switching language must not disturb achievements');
  assert.deepEqual(saveAfter.daily, saveBefore.daily, 'switching language must not disturb daily progress');

  // Gameplay still works in Bengali.
  const closeSettingsBn = [...document.querySelectorAll('button')].find(element => element.textContent === 'সেটিংস বন্ধ');
  assert.ok(closeSettingsBn, 'the settings close button should be translated');
  await click(closeSettingsBn);
  await key('Escape');
  const playBn = [...document.querySelectorAll('button')].find(element => (element.textContent || '').startsWith('খেলুন'));
  assert.ok(playBn, 'the play button should be translated');
  await click(playBn);
  await flush(async () => { await new Promise(resolve => setTimeout(resolve, 50)); });
  const arrowsBn = [...document.querySelectorAll('g.arrow-interactive')];
  assert.ok(arrowsBn.length > 0, 'a level must load after switching language');
  assert.match(arrowsBn[0].getAttribute('aria-label'), /মুখী তীর$/, 'arrow labels must be translated');
  // Tap a blocked arrow and check the toast and announcement language.
  const heartsBn = () => document.querySelector('.game-hearts').getAttribute('aria-label');
  for (const element of arrowsBn) {
    if (heartsBn() !== '৩ হার্ট') break;
    if (element.isConnected) await click(element);
  }
  assert.equal(heartsBn(), '২ হার্ট', 'expected a blocked arrow on the board');
  assert.match(document.querySelector('.game-toast').textContent, /ভুল ট্যাপ|খাঁচায় আটকে/, 'the toast must be in Bengali');
  assert.match(document.querySelector('[data-live="assertive"]').textContent, /ভুল ট্যাপ। ২টি হার্ট বাকি/, 'the announcement must be in Bengali');
  assert.equal(document.documentElement.lang, 'bn', 'the document language persists into play');

  // ------------------------------------------------------------------
  // Privacy controls: every optional purpose starts off and is a real switch.
  // ------------------------------------------------------------------
  const privacySaveBefore = JSON.parse(localStorage.getItem('arrow-escape-save-v1'));
  assert.deepEqual(privacySaveBefore.consent, { analytics: false, crash: false, cloud: false },
    'a save must start with every optional purpose withheld');

  // Return to English so the rest of this section can use the English labels,
  // which also proves the switch works in both directions.
  await key('Escape');
  await click(button('সেটিংস'));
  await click([...document.querySelectorAll('button')].find(element => element.textContent === 'English'));
  assert.equal(document.documentElement.lang, 'en', 'switching back to English must update the document language');
  await click([...document.querySelectorAll('button')].find(element => element.textContent === 'Close settings'));
  await click(button('Settings'));
  const consentSwitches = ['Gameplay analytics', 'Crash reports', 'Cloud backup'];
  for (const label of consentSwitches) {
    const toggle = button(label);
    assert.ok(toggle, `settings must expose the "${label}" consent switch`);
    assert.equal(toggle.getAttribute('aria-checked'), 'false', `${label} must start withheld`);
    assert.equal(toggle.getAttribute('role'), 'switch', `${label} must be a switch, not a link`);
  }
  assert.match(text(), /Everything optional is off by default/, 'the privacy note must state the default');

  // Granting analytics persists it.
  await click(button('Gameplay analytics'));
  let privacySave = JSON.parse(localStorage.getItem('arrow-escape-save-v1'));
  assert.equal(privacySave.consent.analytics, true, 'granting analytics must persist');
  assert.equal(privacySave.consent.crash, false, 'granting one purpose must not grant another');
  assert.equal(button('Gameplay analytics').getAttribute('aria-checked'), 'true', 'the switch must reflect the granted state');

  // Revoking clears the queued telemetry in the same tick.
  await click(button('Gameplay analytics'));
  privacySave = JSON.parse(localStorage.getItem('arrow-escape-save-v1'));
  assert.equal(privacySave.consent.analytics, false, 'revoking must persist');
  assert.equal(localStorage.getItem('arrow-escape-analytics-v1'), null, 'revoking must drop the queued telemetry');

  // Crash reporting is an independent purpose.
  await click(button('Crash reports'));
  privacySave = JSON.parse(localStorage.getItem('arrow-escape-save-v1'));
  assert.equal(privacySave.consent.crash, true);
  assert.equal(privacySave.consent.analytics, false);

  // Export is always available: the player owns their data. The payload itself
  // is asserted in verify-cloud.mjs; here we only need the action to succeed
  // and report back rather than throwing.
  const exportButton = [...document.querySelectorAll('button')].find(element => element.textContent === 'Export save');
  assert.ok(exportButton, 'settings must offer a save export');
  await click(exportButton);
  assert.match(text(), /Save exported|Export is not available here/,
    'the export action must report its outcome rather than throwing');

  // Deleting the cloud backup with no backend configured reports that plainly.
  const deleteCloud = [...document.querySelectorAll('button')].find(element => element.textContent === 'Delete cloud backup');
  assert.ok(deleteCloud, 'settings must offer a cloud-data delete');
  await click(deleteCloud);
  assert.match(text(), /Cloud backup is not configured|Cloud backup deleted/,
    'the delete action must report its outcome');

  // Revoking crash reporting drops its queue too.
  await click(button('Crash reports'));
  privacySave = JSON.parse(localStorage.getItem('arrow-escape-save-v1'));
  assert.equal(privacySave.consent.crash, false);
  assert.equal(localStorage.getItem('arrow-escape-crash-v1'), null, 'revoking must drop the queued crash reports');

  const closeSettingsPrivacy = [...document.querySelectorAll('button')].find(element => element.textContent === 'Close settings');
  await click(closeSettingsPrivacy);
  assert.equal(document.querySelector('[role="dialog"]'), null, 'closing settings should remove the dialog');

  // ------------------------------------------------------------------
  // Crash screen: a render error must be caught, and the screen must say
  // what broke. A generic "something went wrong" tells a player nothing and
  // forces a developer to ask them to open DevTools.
  // ------------------------------------------------------------------
  const { default: Boundary } = await server.ssrLoadModule('/src/components/ErrorBoundary.jsx');
  const crashContainer = document.createElement('div');
  document.body.appendChild(crashContainer);
  const crashRoot = createRoot(crashContainer);
  const Boom = () => { throw new Error('Synthetic render failure'); };
  await flush(() => crashRoot.render(React.createElement(Boundary, null, React.createElement(Boom))));
  assert.match(crashContainer.textContent, /Something went wrong/, 'the crash screen must replace the broken tree');
  assert.match(crashContainer.textContent, /Synthetic render failure/,
    'the crash screen must show what actually broke');
  assert.match(crashContainer.textContent, /Technical details/, 'the detail must be discoverable');
  assert.ok(crashContainer.querySelector('details'), 'the detail is collapsed by default');
  await flush(() => crashRoot.unmount());
  crashContainer.remove();

  console.log('Verified DOM interactions: menu settings/focus, auto-pause, free-arrow play and undo, blocked-heart undo, zoom/Fit, modal focus, keyboard shortcuts, relaxed mode, navigation, daily determinism, achievements panel, language switching, consent controls and the crash screen.');
} finally {
  if (root) {
    if (act) await act(async () => { root.unmount(); });
    else root.unmount();
  }
  await server.close();
  dom.window.close();
}

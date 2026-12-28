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
  const freeArrow = generator.findFreeArrows(level.arrows, level.size, { cage: level.cage })[0];
  assert.ok(freeArrow, 'the tutorial must have a guaranteed-free arrow');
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
  const arrows = () => [...document.querySelectorAll('g[aria-label^="Arrow pointing"]')];
  const text = () => document.body.textContent;

  root = createRoot(document.getElementById('root'));
  await flush(() => root.render(React.createElement(App)));
  assert.match(text(), /Arrow Escape/);
  assert.equal(document.querySelectorAll('[role="tab"]').length, 5);
  assert.match(text(), /Total stars/);

  const play = [...document.querySelectorAll('button')].find(element => element.textContent.includes('Play — Level'));
  await click(play);
  assert.match(text(), /Level 1/);
  assert.equal(arrows().length, level.arrows.length);
  assert.match(text(), /Tap a free arrow to slide it out/);

  await click(arrows()[freeIndex]);
  assert.equal(arrows().length, level.arrows.length - 1);
  assert.doesNotMatch(text(), /Tap a free arrow to slide it out/);
  assert.match(text(), /1 moves/);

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

  await click(button('Pause'));
  assert.match(text(), /Paused/);
  assert.match(text(), /Settings/);
  const relaxed = button('Relaxed / Practice');
  await click(relaxed);
  assert.equal(button('Relaxed / Practice').getAttribute('aria-checked'), 'true');
  await click([...document.querySelectorAll('button')].find(element => element.textContent === 'Resume'));

  const remaining = level.arrows.filter(arrow => arrow.id !== freeArrow.id);
  const occupied = generator.buildOccupied(remaining, level.size);
  const blockedIndex = remaining.findIndex(arrow => !generator.checkRay(arrow, occupied, level.size, { cage: level.cage }).free);
  assert.ok(blockedIndex >= 0, 'expected a blocked arrow for practice-mode verification');
  await click(arrows()[blockedIndex]);
  assert.ok(document.querySelector('[aria-label="3 hearts"]'), 'relaxed mode must preserve hearts');
  assert.match(text(), /Relaxed mode — no heart lost/);

  await key('Escape');
  assert.match(text(), /Play — Level/);
  assert.doesNotMatch(text(), /Paused/);

  console.log('Verified DOM interactions: level start, free-arrow play, coach dismissal, zoom/Fit, keyboard shortcuts, settings, relaxed mode, and Escape navigation.');
} finally {
  if (root) {
    if (act) await act(async () => { root.unmount(); });
    else root.unmount();
  }
  await server.close();
  dom.window.close();
}

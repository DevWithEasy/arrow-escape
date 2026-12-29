import assert from 'node:assert/strict';
import {
  SHARE_FORBIDDEN_KEYS,
  buildShareCardSvg,
  buildShareSummary,
  buildShareText,
  canNativeShare,
  shareResult,
} from '../src/game/shareCard.js';
import { t } from '../src/game/i18n.js';

/**
 * Result sharing verification.
 *
 * The two hard rules are enforced here, not just documented:
 *   - No puzzle spoiler: nothing about the board layout, arrow directions or
 *     the solution order may appear in the shared text or the SVG card.
 *   - No network: sharing is a local hand-off to the Web Share API or the
 *     clipboard, so it works offline and never phones home.
 */

// ------------------------------------------------------------------ summary

const summary = buildShareSummary({
  levelIndex: 41,
  daily: false,
  dateString: null,
  stars: 3,
  score: 2450,
  moves: 58,
  hearts: 2,
  powerupsUsed: 0,
});
assert.equal(summary.levelIndex, 41);
assert.equal(summary.levelNumber, 42, 'the summary stores the 1-based level number');
assert.equal(summary.chapter, 'River');
assert.equal(summary.daily, false);
assert.equal(summary.stars, 3);
assert.equal(summary.score, 2450);
assert.equal(summary.moves, 58);
assert.equal(summary.hearts, 2);

// Nothing that could reconstruct the board may be carried.
for (const key of SHARE_FORBIDDEN_KEYS) {
  assert.ok(!(key in summary), `the share summary must not carry ${key}`);
}
assert.deepEqual(
  Object.keys(summary).sort(),
  ['bestScore', 'chapter', 'daily', 'dateString', 'hearts', 'levelIndex', 'levelNumber', 'moves', 'powerupsUsed', 'score', 'stars'].filter(key => key in summary),
  'the summary keeps exactly the fields the card is allowed to know',
);

// Out-of-range and garbage input is clamped, never passed through.
const clamped = buildShareSummary({ levelIndex: -5, stars: 99, score: -10, moves: 1e9, hearts: 42, powerupsUsed: -1 });
assert.equal(clamped.levelIndex, 0);
assert.equal(clamped.stars, 3);
assert.equal(clamped.score, 0);
assert.equal(clamped.hearts, 3);
assert.equal(clamped.powerupsUsed, 0);
assert.ok(Number.isFinite(clamped.moves));
assert.deepEqual(buildShareSummary(), buildShareSummary({}), 'an empty summary is still valid');

// --------------------------------------------------------------------- text

const text = buildShareText('en', summary);
assert.match(text, /Arrow Escape/);
assert.match(text, /River/);
assert.match(text, /Level 42/);
assert.match(text, /★★★/);
assert.match(text, /2,450/, 'scores are grouped for readability');
assert.match(text, /58 moves/);
assert.match(text, /2 hearts/);

// The text must not leak the solution in any form.
for (const key of SHARE_FORBIDDEN_KEYS) {
  assert.doesNotMatch(text, new RegExp(`\\b${key}\\b`, 'i'), `the share text must not mention ${key}`);
}
assert.doesNotMatch(text, /\[\[|\{\{|\]\[/, 'no coordinate-like data may appear in the text');

// The Bengali text is translated, not English with Bengali characters bolted on.
const bnText = buildShareText('bn', summary);
assert.match(bnText, /অ্যারো এসকেপ/);
assert.doesNotMatch(bnText, /Arrow Escape/);
assert.match(bnText, /লেভেল ৪২/, 'Bengali digits must be used for the level number');
assert.match(bnText, /স্কোর ২,৪৫০/, 'Bengali digits must be used for the score');

// Daily summaries use the daily template and carry the date.
const dailySummary = buildShareSummary({ levelIndex: 7, daily: true, dateString: '2026-12-28', stars: 2, score: 1100, moves: 44, hearts: 3 });
const dailyText = buildShareText('en', dailySummary);
assert.match(dailyText, /Daily/);
assert.match(dailyText, /★★/);
assert.match(dailyText, /1,100/);
assert.doesNotMatch(dailyText, /Level 8/, 'the daily text must not show a campaign level number');

// ---------------------------------------------------------------------- SVG

const svg = buildShareCardSvg('en', summary);
assert.match(svg, /^<svg /);
assert.match(svg, /<\/svg>$/);
assert.match(svg, /width="640"/);
assert.match(svg, /height="360"/);
assert.match(svg, /role="img"/);
assert.match(svg, /aria-label=/);
// Standalone: no external references, no script, no embedded image.
assert.doesNotMatch(svg, /<script/i);
assert.doesNotMatch(svg, /<image/i);
assert.doesNotMatch(svg, /https?:\/\/(?!www\.w3\.org)/, 'the card must not reference an external URL');

// The card states plainly that it contains no solution.
assert.ok(svg.includes(t('en', 'share.noSolution')), 'the card must disclose that it carries no solution');

// The card renders only locale strings and numbers, so no caller-supplied free
// text can break out of an XML node. A crafted chapter string is ignored.
const malicious = buildShareSummary({ levelIndex: 0, stars: 1, score: 1, moves: 1, hearts: 1 });
malicious.chapter = '</text><script>alert(1)</script>';
const maliciousSvg = buildShareCardSvg('en', malicious);
assert.doesNotMatch(maliciousSvg, /<script/i, 'no script tag may reach the card');
assert.doesNotMatch(maliciousSvg, /alert\(1\)/, 'caller-supplied chapter text must not be rendered');
assert.match(maliciousSvg, /First Escape/, 'the chapter is resolved from the level index, not the summary text');

// The Bengali card renders Bengali text.
const bnSvg = buildShareCardSvg('bn', summary);
assert.match(bnSvg, /অ্যারো এসকেপ/);
assert.match(bnSvg, /লেভেল ৪২/);

// ------------------------------------------------------------- sharing paths

// No navigator at all (SSR) must fail cleanly, not throw.
assert.equal(canNativeShare(null), false);
assert.equal(canNativeShare(undefined), false);
assert.equal(canNativeShare({}), false, 'a navigator without share() is not shareable');
assert.equal(canNativeShare({ share() {} }), false, 'a navigator without canShare() is not shareable');
assert.equal(canNativeShare({ share() {}, canShare: () => true }), true);

// Native share is preferred when the platform offers it.
let sharedText = null;
const nativeNav = {
  canShare: () => true,
  share: async payload => { sharedText = payload.text; },
};
assert.equal(await shareResult(nativeNav, 'en', summary), 'native');
assert.equal(sharedText, text, 'the native share must receive exactly the built text');

// A platform that refuses canShare() falls back to the clipboard.
let copied = null;
const clipboardNav = {
  canShare: () => false,
  share: async () => { throw new Error('should not be called'); },
  clipboard: { writeText: async value => { copied = value; } },
};
assert.equal(await shareResult(clipboardNav, 'en', summary), 'clipboard');
assert.equal(copied, text);

// A throwing native share (user cancelled) must still fall back, not throw.
const cancelNav = {
  canShare: () => true,
  share: async () => { throw new Error('AbortError'); },
  clipboard: { writeText: async value => { copied = value; } },
};
assert.equal(await shareResult(cancelNav, 'en', summary), 'clipboard');
assert.equal(copied, text);

// A denied clipboard reports failure rather than throwing.
const deniedNav = {
  clipboard: { writeText: async () => { throw new Error('NotAllowedError'); } },
};
assert.equal(await shareResult(deniedNav, 'en', summary), 'failed');
assert.equal(await shareResult(null, 'en', summary), 'failed');

// Sharing must never make a network request.
const shareSource = await import('node:fs').then(fs => fs.promises.readFile(new URL('../src/game/shareCard.js', import.meta.url), 'utf8'));
assert.doesNotMatch(shareSource, /\bfetch\s*\(/, 'sharing must not use fetch');
assert.doesNotMatch(shareSource, /XMLHttpRequest/);
assert.doesNotMatch(shareSource, /https?:\/\/(?!www\.w3\.org)/, 'the only URL allowed is the SVG namespace');

console.log('Verified spoiler-free, network-free result sharing: summary fields, text, SVG card and share fallbacks.');

// Campaign chapter metadata. Presentation only — generation never reads this
// module, so a theme or label change cannot alter board determinism.
//
// Ranges are one-based UI level numbers, matching CAMPAIGN_STRUCTURE.md.
export const CHAPTERS = Object.freeze([
  Object.freeze({
    id: 'tutorial', name: 'First Escape', from: 1, to: 10,
    theme: 'chapter-tutorial', accent: '#4338ca',
    purpose: 'Open with dense 10–15 arrow boards and build scanning, order and rescue skills.',
  }),
  Object.freeze({
    id: 'meadow', name: 'Meadow', from: 11, to: 30,
    theme: 'chapter-meadow', accent: '#15803d',
    purpose: 'Establish scanning, order and the first rescue decisions.',
  }),
  Object.freeze({
    id: 'river', name: 'River', from: 31, to: 60,
    theme: 'chapter-river', accent: '#0369a1',
    purpose: 'Mix bent paths with cage pressure and longer planning.',
  }),
  Object.freeze({
    id: 'canyon', name: 'Canyon', from: 61, to: 85,
    theme: 'chapter-canyon', accent: '#c2410c',
    purpose: 'Introduce dense masks and multi-step order decisions.',
  }),
  Object.freeze({
    id: 'summit', name: 'Summit', from: 86, to: 99,
    theme: 'chapter-summit', accent: '#6d28d9',
    purpose: 'Combine every learned mechanic before the final challenge.',
  }),
  Object.freeze({
    id: 'legend', name: 'Legend', from: 100, to: 100,
    theme: 'chapter-legend', accent: '#fbbf24',
    purpose: 'Deliver a readable final generated challenge.',
  }),
]);

/** Chapter containing the given zero-based campaign index. */
export function getChapter(levelIndex) {
  const n = Math.max(1, Math.min(CHAPTERS[CHAPTERS.length - 1].to, Math.floor(Number(levelIndex) || 0) + 1));
  return CHAPTERS.find(ch => n >= ch.from && n <= ch.to) || CHAPTERS[0];
}

/** CSS class that activates a chapter's palette on any container. */
export function chapterThemeClass(levelIndex) {
  return getChapter(levelIndex).theme;
}

/** Human-readable chapter label for HUD / selector headers. */
export function chapterLabel(levelIndex) {
  const ch = getChapter(levelIndex);
  return ch.id === 'tutorial' ? `Starter · ${ch.name}` : `Chapter ${CHAPTERS.indexOf(ch) - 1} · ${ch.name}`;
}

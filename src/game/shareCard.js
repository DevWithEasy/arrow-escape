import { t, formatDate } from './i18n.js';
import { getChapter } from './chapters.js';

/**
 * Result sharing.
 *
 * Two hard rules:
 *
 * 1. **No puzzle spoiler.** The card carries the level number, chapter, stars,
 *    score, moves and hearts — never the board layout, arrow directions or the
 *    solution order. A player who sees the card learns that a level was cleared,
 *    not how.
 * 2. **No personal information.** Nothing from the save (power-up counts,
 *    unlock state, best scores, device data) leaves the page, and no network
 *    request is made. Sharing uses the Web Share API or the clipboard, both of
 *    which hand the text to the user's own app.
 *
 * `buildShareCardSvg` returns a standalone SVG string so the card can be
 * rendered offline with zero assets.
 */

const SVG_WIDTH = 640;
const SVG_HEIGHT = 360;

/** Everything the card is allowed to know. */
export function buildShareSummary(input = {}) {
  const rawIndex = Number(input.levelIndex);
  const levelIndex = Number.isFinite(rawIndex) && rawIndex >= 0 ? Math.floor(rawIndex) : 0;
  return {
    levelIndex,
    levelNumber: levelIndex + 1,
    chapter: getChapter(levelIndex).name,
    daily: Boolean(input.daily),
    dateString: typeof input.dateString === 'string' ? input.dateString : null,
    stars: Math.min(3, Math.max(0, Math.floor(Number(input.stars) || 0))),
    score: Math.max(0, Math.floor(Number(input.score) || 0)),
    moves: Math.max(0, Math.floor(Number(input.moves) || 0)),
    hearts: Math.min(3, Math.max(0, Math.floor(Number(input.hearts) || 0))),
    powerupsUsed: Math.max(0, Math.floor(Number(input.powerupsUsed) || 0)),
  };
}

/** Plain-text share body. Localised, spoiler-free. */
export function buildShareText(locale, summary) {
  const stars = '★'.repeat(summary.stars) + '☆'.repeat(3 - summary.stars);
  if (summary.daily && summary.dateString) {
    return t(locale, 'share.textDaily', {
      date: formatDate(locale, summary.dateString),
      stars,
      score: summary.score,
      moves: summary.moves,
    });
  }
  return t(locale, 'share.text', {
    chapter: t(locale, `chapter.${getChapter(summary.levelIndex).id}`) || summary.chapter,
    level: summary.levelNumber,
    stars,
    score: summary.score,
    moves: summary.moves,
    hearts: summary.hearts,
  });
}

function escapeXml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Standalone SVG card. Contains only the summary fields above — there is no
 * grid, no arrow path and no ordering information anywhere in the output.
 */
export function buildShareCardSvg(locale, summary) {
  const stars = '★'.repeat(summary.stars) + '☆'.repeat(3 - summary.stars);
  const title = summary.daily && summary.dateString
    ? `${t(locale, 'daily.title')} · ${formatDate(locale, summary.dateString)}`
    : `${t(locale, `chapter.${getChapter(summary.levelIndex).id}`)} · ${t(locale, 'common.level', { level: summary.levelNumber })}`;
  const lines = [
    `${t(locale, 'modal.score')}: ${summary.score}`,
    `${t(locale, 'modal.movesLabel')}: ${summary.moves}`,
    `${t(locale, 'modal.heartsLeft')}: ${summary.hearts}`,
  ];

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${SVG_WIDTH}" height="${SVG_HEIGHT}" viewBox="0 0 ${SVG_WIDTH} ${SVG_HEIGHT}" role="img" aria-label="${escapeXml(title)}">
  <defs>
    <linearGradient id="card" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0f172a"/>
      <stop offset="55%" stop-color="#1e1b4b"/>
      <stop offset="100%" stop-color="#312e81"/>
    </linearGradient>
  </defs>
  <rect width="${SVG_WIDTH}" height="${SVG_HEIGHT}" rx="28" fill="url(#card)"/>
  <text x="48" y="86" font-family="system-ui, sans-serif" font-size="34" font-weight="800" fill="#e0e7ff">${escapeXml(t(locale, 'app.title'))}</text>
  <text x="48" y="132" font-family="system-ui, sans-serif" font-size="20" font-weight="600" fill="#a5b4fc">${escapeXml(title)}</text>
  <text x="48" y="212" font-family="system-ui, sans-serif" font-size="52" font-weight="800" fill="#fbbf24">${escapeXml(stars)}</text>
  ${lines.map((line, index) => (
    `<text x="48" y="${268 + index * 30}" font-family="system-ui, sans-serif" font-size="20" font-weight="600" fill="#f8fafc">${escapeXml(line)}</text>`
  )).join('\n  ')}
  <text x="48" y="336" font-family="system-ui, sans-serif" font-size="14" font-weight="500" fill="#818cf8">${escapeXml(t(locale, 'share.noSolution'))}</text>
</svg>`;
}

/** True when the platform can hand text to another app. */
export function canNativeShare(nav) {
  return Boolean(nav && typeof nav.share === 'function' && typeof nav.canShare === 'function');
}

/**
 * Share a result. Resolves to 'native' | 'clipboard' | 'failed'.
 * Never throws: sharing is a nice-to-have and must not break the result screen.
 */
export async function shareResult(nav, locale, summary) {
  const text = buildShareText(locale, summary);
  if (canNativeShare(nav)) {
    try {
      if (nav.canShare({ text })) {
        await nav.share({ text });
        return 'native';
      }
    } catch { /* user cancelled or the platform refused; fall through */ }
  }
  try {
    if (nav?.clipboard && typeof nav.clipboard.writeText === 'function') {
      await nav.clipboard.writeText(text);
      return 'clipboard';
    }
  } catch { /* clipboard can be denied; report failure */ }
  return 'failed';
}

/** Guards used by the test suite: no layout or solution data may appear. */
export const SHARE_FORBIDDEN_KEYS = Object.freeze([
  'arrows', 'cells', 'solution', 'dir', 'head', 'cage', 'activeCells', 'size', 'seed',
]);

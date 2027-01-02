import React, { useState } from 'react';
import { LEVELS } from '../game/levelConfigs.js';
import { formatGiftCooldown, getGiftStatus } from '../game/economy.js';
import { ACHIEVEMENTS, achievementProgress } from '../game/achievements.js';
import { formatDuration, normaliseLocale, t } from '../game/i18n.js';
import { Icon } from './Icons.jsx';
import { LevelSelector } from './LevelSelector.jsx';
import { SettingsPanel } from './SettingsPanel.jsx';
import { ModalDialog } from './ModalDialog.jsx';
import { InstallBanner } from './InstallBanner.jsx';

/**
 * App mark shown in the hero. The dark rounded tile and glow live on the
 * wrapper class; the SVG only draws the two interlocking escape arrows.
 */
function BrandMark() {
  return (
    <svg viewBox="0 0 64 64" className="w-full h-full" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="brandGoldArrow" x1="16" y1="16" x2="54" y2="48" gradientUnits="userSpaceOnUse">
          <stop stopColor="#fef08a" />
          <stop offset="1" stopColor="#f59e0b" />
        </linearGradient>
        <linearGradient id="brandTealArrow" x1="10" y1="36" x2="46" y2="58" gradientUnits="userSpaceOnUse">
          <stop stopColor="#a5f3fc" />
          <stop offset="1" stopColor="#22d3ee" />
        </linearGradient>
      </defs>
      <path
        d="M20 45V25a6 6 0 0 1 6-6h18"
        stroke="url(#brandGoldArrow)"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M44 10.5 55 19l-11 8.5V10.5Z" fill="url(#brandGoldArrow)" />
      <path
        d="M43 34v8a6 6 0 0 1-6 6H23"
        stroke="url(#brandTealArrow)"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M19 39 9 48l10 9V39Z" fill="url(#brandTealArrow)" />
    </svg>
  );
}

/**
 * Soft-3D isometric tile used as hero decoration. Each side gets its own
 * gradient ids so the two SVGs never reference each other's paint servers.
 */
function IsoArrowTile({ side }) {
  const suffix = side === 'left' ? 'L' : 'R';
  const topStroke = side === 'left' ? '#fda4af' : '#6ee7b7';
  const baseStart = side === 'left' ? '#fecdd3' : '#a7f3d0';
  const baseEnd = side === 'left' ? '#fda4af' : '#6ee7b7';
  const arrowStart = side === 'left' ? '#fb7185' : '#34d399';
  const arrowEnd = side === 'left' ? '#e11d48' : '#059669';
  return (
    <svg viewBox="0 0 80 84" className="w-full h-full" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={`menuIsoTop${suffix}`} x1="18" y1="14" x2="64" y2="60" gradientUnits="userSpaceOnUse">
          <stop stopColor="#ffffff" />
          <stop offset="1" stopColor={side === 'left' ? '#fff1f2' : '#ecfdf5'} />
        </linearGradient>
        <linearGradient id={`menuIsoBase${suffix}`} x1="16" y1="36" x2="62" y2="72" gradientUnits="userSpaceOnUse">
          <stop stopColor={baseStart} />
          <stop offset="1" stopColor={baseEnd} />
        </linearGradient>
        <linearGradient id={`menuIsoArrow${suffix}`} x1="24" y1="24" x2="52" y2="46" gradientUnits="userSpaceOnUse">
          <stop stopColor={arrowStart} />
          <stop offset="1" stopColor={arrowEnd} />
        </linearGradient>
      </defs>
      <ellipse cx="40" cy="70" rx="24" ry="6" fill="#0f172a" opacity=".12" />
      <g transform="translate(40 43) scale(1 .64) rotate(45)">
        <rect
          x="-25" y="-25" width="50" height="50" rx="12"
          fill={`url(#menuIsoBase${suffix})`}
          stroke={topStroke}
          strokeOpacity=".8"
          strokeWidth="1.2"
        />
      </g>
      <g transform="translate(40 36) scale(1 .64) rotate(45)">
        <rect
          x="-25" y="-25" width="50" height="50" rx="12"
          fill={`url(#menuIsoTop${suffix})`}
          stroke={topStroke}
          strokeOpacity=".9"
          strokeWidth="1.5"
        />
      </g>
      {side === 'left' ? (
        <>
          <path d="M25 42 45 30" stroke={`url(#menuIsoArrow${suffix})`} strokeWidth="6.5" strokeLinecap="round" />
          <path d="M54 24.5 38 27.5 47.5 38 54 24.5Z" fill={`url(#menuIsoArrow${suffix})`} />
        </>
      ) : (
        <>
          <path d="M38 43 43 27" stroke={`url(#menuIsoArrow${suffix})`} strokeWidth="6.5" strokeLinecap="round" />
          <path d="M46.5 20.5 34 31.5 47 34.5 46.5 20.5Z" fill={`url(#menuIsoArrow${suffix})`} />
        </>
      )}
    </svg>
  );
}

/** Colorful glossy game glyphs for the menu cards, power-up strip and tip. */
function MenuGlyph({ name, className = 'w-6 h-6' }) {
  if (name === 'calendar') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="menuGlyphCalTop" x1="3" y1="5" x2="21" y2="10" gradientUnits="userSpaceOnUse">
            <stop stopColor="#4f46e5" />
            <stop offset="1" stopColor="#2563eb" />
          </linearGradient>
        </defs>
        <rect x="3.5" y="5" width="17" height="15.5" rx="4" fill="#ffffff" stroke="#1e40af" strokeWidth="1.8" />
        <path d="M3.5 9a4 4 0 0 1 4-4h9a4 4 0 0 1 4 4v1.5h-17V9Z" fill="url(#menuGlyphCalTop)" />
        <path d="M8 3v4M16 3v4" stroke="#1e3a8a" strokeWidth="2" strokeLinecap="round" />
        <circle cx="9" cy="14.5" r="1.4" fill="#f59e0b" />
        <circle cx="14.5" cy="14.5" r="1.4" fill="#3b82f6" />
        <path d="M8.2 18h7.5" stroke="#93c5fd" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  if (name === 'infinity') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="menuGlyphInfinity" x1="4" y1="12" x2="20" y2="12" gradientUnits="userSpaceOnUse">
            <stop stopColor="#7c3aed" />
            <stop offset="0.5" stopColor="#c026d3" />
            <stop offset="1" stopColor="#ec4899" />
          </linearGradient>
        </defs>
        <path
          d="M8.2 8.5C6.2 8.5 4.5 10.1 4.5 12s1.7 3.5 3.7 3.5c2.8 0 4.8-7 7.6-7 2 0 3.7 1.6 3.7 3.5s-1.7 3.5-3.7 3.5c-2.8 0-4.8-7-7.6-7Z"
          stroke="url(#menuGlyphInfinity)"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (name === 'gift') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="menuGlyphGiftBox" x1="4" y1="10" x2="20" y2="21" gradientUnits="userSpaceOnUse">
            <stop stopColor="#fde047" />
            <stop offset="1" stopColor="#f59e0b" />
          </linearGradient>
          <linearGradient id="menuGlyphGiftRibbon" x1="8" y1="3" x2="16" y2="21" gradientUnits="userSpaceOnUse">
            <stop stopColor="#fb7185" />
            <stop offset="1" stopColor="#e11d48" />
          </linearGradient>
        </defs>
        <rect x="4" y="10" width="16" height="11" rx="2.6" fill="url(#menuGlyphGiftBox)" stroke="#b45309" strokeWidth="1.4" />
        <rect x="3" y="7" width="18" height="5" rx="2.2" fill="#fef08a" stroke="#b45309" strokeWidth="1.4" />
        <path d="M12 7v14" stroke="url(#menuGlyphGiftRibbon)" strokeWidth="2.8" />
        <path
          d="M12 7C9.3 7 7.6 5.8 7.6 4.4 7.6 3.2 8.6 2.2 10 2.2c1.7 0 2 2.5 2 4.8Zm0 0c2.7 0 4.4-1.2 4.4-2.6 0-1.2-1-2.2-2.4-2.2-1.7 0-2 2.5-2 4.8Z"
          fill="#fb7185"
          stroke="#be123c"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (name === 'cap') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="menuGlyphCap" x1="3" y1="5" x2="21" y2="18" gradientUnits="userSpaceOnUse">
            <stop stopColor="#4f46e5" />
            <stop offset="1" stopColor="#312e81" />
          </linearGradient>
        </defs>
        <path d="M2.6 9.4 12 4.8l9.4 4.6L12 14 2.6 9.4Z" fill="url(#menuGlyphCap)" stroke="#312e81" strokeWidth=".8" strokeLinejoin="round" />
        <path
          d="M6.5 12.1v4.1c0 1.3 2.5 2.3 5.5 2.3s5.5-1 5.5-2.3v-4.1"
          stroke="url(#menuGlyphCap)"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        <path d="M21.4 9.4v5.2" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" />
        <circle cx="21.4" cy="15.2" r="1.3" fill="#fbbf24" />
      </svg>
    );
  }
  if (name === 'bulb') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="menuGlyphBulb" x1="12" y1="3" x2="12" y2="18" gradientUnits="userSpaceOnUse">
            <stop stopColor="#d97706" />
            <stop offset="1" stopColor="#b45309" />
          </linearGradient>
          <linearGradient id="menuGlyphBulbFill" x1="8" y1="4" x2="16" y2="17" gradientUnits="userSpaceOnUse">
            <stop stopColor="#fef08a" />
            <stop offset="1" stopColor="#f59e0b" />
          </linearGradient>
        </defs>
        <path
          d="M12 2.8a6.3 6.3 0 0 0-4 11.2c.7.6 1.1 1.3 1.3 2.1h5.4c.2-.8.6-1.5 1.3-2.1a6.3 6.3 0 0 0-4-11.2Z"
          fill="url(#menuGlyphBulbFill)"
          stroke="url(#menuGlyphBulb)"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path d="M9.5 19.2h5M10.3 21.4h3.4" stroke="#64748b" strokeWidth="1.9" strokeLinecap="round" />
        <path d="M12 7.2a3.3 3.3 0 0 0-2.1 5.8" stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" opacity=".85" />
      </svg>
    );
  }
  if (name === 'eraser') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="menuGlyphEraser" x1="4" y1="5" x2="20" y2="19" gradientUnits="userSpaceOnUse">
            <stop stopColor="#be123c" />
            <stop offset="1" stopColor="#1d4ed8" />
          </linearGradient>
          <linearGradient id="menuGlyphEraserFill" x1="5" y1="5" x2="18" y2="19" gradientUnits="userSpaceOnUse">
            <stop stopColor="#fda4af" />
            <stop offset="0.52" stopColor="#fb7185" />
            <stop offset="0.53" stopColor="#93c5fd" />
            <stop offset="1" stopColor="#3b82f6" />
          </linearGradient>
        </defs>
        <path
          d="M14.3 4.6 4.8 14.1a2.2 2.2 0 0 0 0 3.1l1.9 1.9h6.6l6.7-6.7a2.2 2.2 0 0 0 0-3.1l-2.6-2.6a2.2 2.2 0 0 0-3.1 0Z"
          fill="url(#menuGlyphEraserFill)"
          stroke="url(#menuGlyphEraser)"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path d="m9.2 9.7 5.4 5.4" stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" opacity=".85" />
        <path d="M13.7 19.2h6.2" stroke="#64748b" strokeWidth="1.9" strokeLinecap="round" />
      </svg>
    );
  }
  if (name === 'wand') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="menuGlyphWand" x1="4" y1="20" x2="18" y2="6" gradientUnits="userSpaceOnUse">
            <stop stopColor="#6d28d9" />
            <stop offset="1" stopColor="#a855f7" />
          </linearGradient>
        </defs>
        <path d="M4 20 15.8 8.2" stroke="url(#menuGlyphWand)" strokeWidth="3.2" strokeLinecap="round" />
        <path d="m14.8 7.2 1.4-1.4" stroke="#fef08a" strokeWidth="1.8" strokeLinecap="round" />
        <path
          d="M18.3 3.2 19 5l1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7.7-1.8ZM7 2.8l.5 1.3 1.3.5-1.3.5L7 6.4 6.5 5.1 5.2 4.6l1.3-.5L7 2.8ZM19.8 12.6l.5 1.3 1.3.5-1.3.5-.5 1.3-.5-1.3-1.3-.5 1.3-.5.5-1.3Z"
          fill="#f59e0b"
        />
      </svg>
    );
  }
  if (name === 'gamepad') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <path
          d="M7.5 8.5h9a4.5 4.5 0 0 1 4.4 5.5l-.9 3.6a2.2 2.2 0 0 1-4 .7L14.8 17H9.2L8 18.3a2.2 2.2 0 0 1-4-.7l-.9-3.6A4.5 4.5 0 0 1 7.5 8.5Z"
          fill="#eef2ff"
          stroke="#4338ca"
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
        <path d="M8 11.2v3.6M6.2 13h3.6" stroke="#4338ca" strokeWidth="1.9" strokeLinecap="round" />
        <circle cx="15" cy="12" r="1.2" fill="#f43f5e" />
        <circle cx="17.3" cy="14.2" r="1.2" fill="#16a34a" />
      </svg>
    );
  }
  return null;
}

/** Golden victory shield that overlaps the top-right corner of the Daily card. */
function CrownBadge() {
  return (
    <span className="menu-crown-badge" aria-hidden="true">
      <svg viewBox="0 0 40 40" className="w-full h-full" fill="none">
        <defs>
          <linearGradient id="menuCrownShield" x1="8" y1="3" x2="32" y2="38" gradientUnits="userSpaceOnUse">
            <stop stopColor="#fbbf24" />
            <stop offset="1" stopColor="#d97706" />
          </linearGradient>
        </defs>
        <path
          d="M20 2.8 35 8.8v11.7c0 7.5-6.6 13.3-15 16.7C11.6 33.8 5 28 5 20.5V8.8L20 2.8Z"
          fill="url(#menuCrownShield)"
          stroke="#ffffff"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path d="M10.5 24.3 12.5 13l5 4.6L20 10.8l2.5 6.8 5-4.6 2 11.3H10.5Z" fill="#ffffff" />
        <rect x="11.5" y="26" width="17" height="2.6" rx="1.3" fill="#ffffff" />
      </svg>
    </span>
  );
}

/** Decorative pastel Daylight Arcade wave backdrop. */
function MenuBackdrop() {
  return (
    <div className="menu-backdrop" aria-hidden="true">
      <svg className="menu-waves" viewBox="0 0 430 932" preserveAspectRatio="xMidYMid slice" fill="none">
        <defs>
          <linearGradient id="menuWaveA" x1="0" y1="0" x2="430" y2="400" gradientUnits="userSpaceOnUse">
            <stop stopColor="#c7d2fe" stopOpacity=".58" />
            <stop offset="1" stopColor="#e0e7ff" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="menuWaveB" x1="430" y1="0" x2="240" y2="430" gradientUnits="userSpaceOnUse">
            <stop stopColor="#bae6fd" stopOpacity=".6" />
            <stop offset="1" stopColor="#dbeafe" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="menuWaveC" x1="0" y1="620" x2="430" y2="932" gradientUnits="userSpaceOnUse">
            <stop stopColor="#dcfce7" stopOpacity=".65" />
            <stop offset="1" stopColor="#fef3c7" stopOpacity=".55" />
          </linearGradient>
          <radialGradient id="menuWaveGlow" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(215 80) rotate(90) scale(215 330)">
            <stop stopColor="#ffffff" stopOpacity=".95" />
            <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
          </radialGradient>
        </defs>
        <ellipse cx="215" cy="72" rx="330" ry="212" fill="url(#menuWaveGlow)" />
        <path d="M0 0h250c-38 64-118 128-250 170V0Z" fill="url(#menuWaveA)" />
        <path d="M430 36c-62 75-100 150-76 218 19 55 64 83 76 108V36Z" fill="url(#menuWaveB)" opacity=".85" />
        <path d="M0 250c96-48 188-20 246 46 54 62 106 86 184 70v-76c-56 20-106 2-150-48-64-72-164-92-280-34v42Z" fill="url(#menuWaveA)" opacity=".55" />
        <path d="M0 694c86-52 166-36 238 16 64 46 128 56 192 28v194H0V694Z" fill="url(#menuWaveC)" />
        <path d="M430 560c-72 24-134 84-148 168-8 50 2 102 22 142h126V560Z" fill="url(#menuWaveB)" opacity=".55" />
      </svg>
    </div>
  );
}

/**
 * Achievements panel.
 *
 * Every row is derived from the same counter map the game writes on a clear, so
 * the panel can never disagree with what the save actually records.
 */
function AchievementsPanel({ save, unlocked = [], locale }) {
  const counters = save?.achievements?.counters || {};
  const unlockedSet = new Set(unlocked);
  const total = ACHIEVEMENTS.length;
  const done = ACHIEVEMENTS.filter(a => unlockedSet.has(a.id)).length;

  return (
    <div className="space-y-2">
      <p className="text-xs font-bold text-ink-muted">
        {t(locale, 'achievements.summary', { unlocked: done, total })}
      </p>
      <ul className="space-y-1.5">
        {ACHIEVEMENTS.map(a => {
          const progress = achievementProgress(a, counters);
          const isDone = unlockedSet.has(a.id);
          return (
            <li
              key={a.id}
              className={`flex items-start gap-2.5 rounded-lg border px-3 py-2 ${
                isDone ? 'border-accent bg-accent-soft' : 'border-line-subtle bg-surface-sunken'
              }`}
            >
              <span
                aria-hidden="true"
                className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-black ${
                  isDone ? 'bg-accent text-ink-inverse' : 'bg-line-subtle text-ink-faint'
                }`}
              >
                {isDone ? '✓' : '·'}
              </span>
              <span className="min-w-0 flex-1">
                <span className={`block text-xs font-extrabold ${isDone ? 'text-ink-strong' : 'text-ink-muted'}`}>
                  {t(locale, a.nameKey)}
                </span>
                <span className="block text-[11px] font-semibold text-ink-faint">
                  {t(locale, a.descKey)}
                </span>
              </span>
              <span className="shrink-0 text-[11px] font-black tabular-nums text-ink-faint">
                {isDone ? t(locale, 'achievements.done') : t(locale, 'achievements.progress', { current: progress.current, target: progress.target })}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function MenuScreen({
  save, clock, onStartLevel, onReplayTutorial, onStartEndless, onStartDaily,
  onClaimGift, onToggleSound, onToggleSetting, onSetVolume, onReset, onSetLocale,
  onToggleConsent, onExportSave, onDeleteCloud,
  authUser = null, authBusy = false, firebaseReady = false,
  onSignInGoogle, onSignOutGoogle, onSyncNow,
  dailyInfo, unlocked = [], newlyUnlocked = [], toast, highContrast = false,
}) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [achievementsOpen, setAchievementsOpen] = useState(false);
  const locale = normaliseLocale(save.locale);
  const continueIdx = Math.min(Math.max(0, save.lastPlayed ?? save.unlocked), save.unlocked, LEVELS.length - 1);
  const giftStatus = getGiftStatus(save, clock);
  const starsByLevel = save.stars || {};
  const totalStars = LEVELS.reduce((total, _, index) => total + (starsByLevel[index] || 0), 0);
  const daily = dailyInfo || { playedToday: false, streak: 0, bestScore: 0, nextInMs: 0 };

  const title = t(locale, 'app.title');
  const splitAt = title.indexOf(' ');
  const titleLead = splitAt > 0 ? title.slice(0, splitAt) : title;
  const titleAccent = splitAt > 0 ? title.slice(splitAt + 1) : '';
  const giftCooldown = formatGiftCooldown(giftStatus.remaining, locale);

  const clearedCount = Math.min(LEVELS.length, Math.max(0, save.unlocked));
  const clearedPct = Math.round((clearedCount / LEVELS.length) * 100);

  return (
    <div className={`menu-shell h-[100dvh] flex flex-col overflow-hidden relative ${highContrast ? 'high-contrast' : ''}`}>
      <MenuBackdrop />

      {/* Top utility bar */}
      <header className="relative z-raised shrink-0 w-full max-w-md lg:max-w-5xl mx-auto px-4 pt-[max(0.65rem,env(safe-area-inset-top))] pb-2 flex items-center justify-between gap-2">
        <div className="menu-star-chip tabular-nums">
          <Icon name="star" className="menu-star-glyph w-4 h-4 shrink-0" />
          <span>{totalStars}</span>
          <span className="menu-star-chip-total">/ {LEVELS.length * 3}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleSound}
            aria-label={save.sound ? t(locale, 'menu.soundOn') : t(locale, 'menu.soundOff')}
            className="menu-icon-btn"
          >
            <Icon name={save.sound ? 'soundOn' : 'soundOff'} className="w-[18px] h-[18px]" />
          </button>
          <button
            type="button"
            onClick={onReplayTutorial}
            aria-label={t(locale, 'menu.replayTutorial')}
            title={t(locale, 'menu.replayTutorial')}
            className="menu-icon-btn"
          >
            <MenuGlyph name="cap" className="w-[18px] h-[18px]" />
          </button>
          <button
            type="button"
            onClick={() => setAchievementsOpen(true)}
            aria-label={t(locale, 'menu.achievements')}
            className="menu-icon-btn"
          >
            <Icon name="trophy" className="w-[18px] h-[18px]" />
          </button>
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            aria-label={t(locale, 'menu.settings')}
            title={authUser ? t(locale, 'toast.synced') : t(locale, 'account.signInGoogle')}
            className="menu-icon-btn relative"
          >
            <Icon name="gear" className="w-[18px] h-[18px]" />
            <span
              aria-hidden="true"
              className={`absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full border-2 border-surface-raised ${
                authUser ? 'bg-success' : 'bg-warning'
              }`}
            />
          </button>
          <button
            type="button"
            onClick={onReset}
            aria-label={t(locale, 'menu.resetProgress')}
            className="menu-icon-btn hover:!text-danger hover:!border-danger"
          >
            <Icon name="restart" className="w-[18px] h-[18px]" />
          </button>
        </div>
      </header>

      <main className="relative z-raised flex-1 min-h-0 w-full max-w-md lg:max-w-5xl mx-auto px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] overflow-y-auto no-scrollbar">
        <div className="space-y-2.5 lg:grid lg:grid-cols-12 lg:gap-6 lg:space-y-0 lg:items-start lg:py-2">
          {/* Left column: Hero stage, Primary Play CTA, Mode Cards & Booster Vault */}
          <div className="space-y-2.5 lg:col-span-5 lg:sticky lg:top-1">
            <section className="menu-hero-stage text-center">
              <div className="menu-hero">
                <div className="menu-iso-tile is-left" aria-hidden="true">
                  <IsoArrowTile side="left" />
                </div>
                <div className="menu-brand-mark" aria-hidden="true">
                  <BrandMark />
                </div>
                <div className="menu-iso-tile is-right" aria-hidden="true">
                  <IsoArrowTile side="right" />
                </div>
              </div>
              <h1 className="menu-title" aria-label={title}>
                <span>{titleLead}</span>
                {titleAccent ? (
                  <>
                    {' '}
                    <span className="menu-title-accent">{titleAccent}</span>
                  </>
                ) : null}
              </h1>
              <p className="menu-tagline">{t(locale, 'app.tagline')}</p>
              <div className="menu-campaign-meter">
                <div className="menu-campaign-bar" aria-hidden="true">
                  <div className="menu-campaign-fill" style={{ width: `${Math.max(4, clearedPct)}%` }} />
                </div>
                <span className="menu-campaign-label tabular-nums">
                  {t(locale, 'menu.campaignProgress', { cleared: clearedCount, total: LEVELS.length })}
                </span>
              </div>
            </section>

            {/* Primary Play Actions */}
            <section className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => onStartLevel(continueIdx)}
                aria-label={t(locale, 'menu.play', { level: continueIdx + 1 })}
                className="menu-play-btn w-full"
              >
                <Icon name="play" className="menu-play-glyph w-6 h-6 shrink-0" />
                <span className="menu-play-label tabular-nums">
                  {`${t(locale, 'menu.play', { level: '' }).split(/\s*[—-]\s*/)[0].trim()} · ${continueIdx + 1}`}
                  <span className="sr-only">{t(locale, 'menu.play', { level: continueIdx + 1 })}</span>
                </span>
                <Icon name="chevronRight" className="menu-play-chevron w-6 h-6 shrink-0" />
              </button>

              {/* Compact 3-tile mode row: Daily, Endless, Gift */}
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => onStartDaily()}
                  aria-label={t(locale, 'daily.title')}
                  className={`menu-tile-card is-daily ${daily.playedToday ? 'is-done' : ''}`}
                >
                  {!daily.playedToday && <span className="menu-tile-dot" aria-hidden="true" />}
                  <span className="menu-tile-icon" aria-hidden="true">
                    <MenuGlyph name="calendar" className="w-5 h-5" />
                  </span>
                  <span className="menu-tile-label">
                    {t(locale, 'daily.title').split(' ')[0]}
                    <span className="sr-only"> {t(locale, 'daily.title')}</span>
                  </span>
                  {daily.streak > 0 && (
                    <span className="menu-tile-meta tabular-nums">{t(locale, 'daily.streak', { count: daily.streak })}</span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => onStartEndless(1)}
                  className="menu-tile-card is-endless"
                >
                  <span className="menu-tile-icon" aria-hidden="true">
                    <MenuGlyph name="infinity" className="w-5 h-5" />
                  </span>
                  <span className="menu-tile-label">{t(locale, 'menu.endless')}</span>
                  {save.endlessBest > 0 && (
                    <span className="menu-tile-meta tabular-nums">{save.endlessBest}</span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={onClaimGift}
                  disabled={!giftStatus.available}
                  aria-label={giftStatus.available ? t(locale, 'menu.freeGift') : t(locale, 'menu.giftCooldown', { time: giftCooldown })}
                  className={`menu-tile-card is-gift ${giftStatus.available ? 'is-ready' : 'is-cooling'}`}
                >
                  {giftStatus.available && <span className="menu-tile-dot is-gift" aria-hidden="true" />}
                  <span className="menu-tile-icon" aria-hidden="true">
                    <MenuGlyph name="gift" className="w-5 h-5" />
                  </span>
                  <span className="menu-tile-label">{t(locale, 'menu.freeGift').split(' ').at(-1)}</span>
                  {!giftStatus.available && (
                    <span className="menu-tile-meta tabular-nums">{giftCooldown}</span>
                  )}
                </button>
              </div>

              {/* Booster Inventory Vault */}
              <div className="menu-power-strip">
                <span className="menu-power-heading">{t(locale, 'menu.powerVault')}</span>
                <div className="menu-power-items">
                  <span className="menu-power-item" aria-label={`${t(locale, 'power.hint')}: ${save.powerups.hint}`} title={t(locale, 'power.hint')}>
                    <MenuGlyph name="bulb" className="w-5 h-5 shrink-0" />
                    <span className="menu-power-text tabular-nums">
                      <strong>{save.powerups.hint}</strong>
                    </span>
                  </span>
                  <span className="menu-power-divider" aria-hidden="true" />
                  <span className="menu-power-item" aria-label={`${t(locale, 'power.eraser')}: ${save.powerups.eraser}`} title={t(locale, 'power.eraser')}>
                    <MenuGlyph name="eraser" className="w-5 h-5 shrink-0" />
                    <span className="menu-power-text tabular-nums">
                      <strong>{save.powerups.eraser}</strong>
                    </span>
                  </span>
                  <span className="menu-power-divider" aria-hidden="true" />
                  <span className="menu-power-item" aria-label={`${t(locale, 'power.wand')}: ${save.powerups.wand}`} title={t(locale, 'power.wand')}>
                    <MenuGlyph name="wand" className="w-5 h-5 shrink-0" />
                    <span className="menu-power-text tabular-nums">
                      <strong>{save.powerups.wand}</strong>
                    </span>
                  </span>
                </div>
              </div>
            </section>
          </div>

          {/* Right column: Chapter World Map & Level Selector */}
          <div className="lg:col-span-7">
            <LevelSelector save={save} onStartLevel={onStartLevel} continueIdx={continueIdx} locale={locale} />
          </div>
        </div>
      </main>

      {achievementsOpen && (
        <ModalDialog labelledBy="menu-achievements-title" className="max-w-sm max-h-[88dvh] overflow-y-auto no-scrollbar">
          <div className="sticky top-0 z-10 -mx-1 mb-2 flex items-center justify-between gap-2 bg-surface-raised pb-2">
            <h2 id="menu-achievements-title" className="text-base font-black text-ink-strong px-1">
              {t(locale, 'achievements.title')}
            </h2>
            <button
              type="button"
              onClick={() => setAchievementsOpen(false)}
              aria-label={t(locale, 'common.close')}
              className="w-9 h-9 rounded-full bg-surface-sunken text-ink-muted hover:text-ink flex items-center justify-center shrink-0 active:scale-95 transition"
            >
              <Icon name="x" className="w-4 h-4" />
            </button>
          </div>
          <AchievementsPanel save={save} unlocked={unlocked} locale={locale} />
        </ModalDialog>
      )}

      {settingsOpen && (
        <ModalDialog labelledBy="menu-settings-title" className="max-w-sm max-h-[88dvh] overflow-y-auto no-scrollbar">
          <div className="sticky top-0 z-10 -mx-1 mb-3 flex items-center justify-between gap-2 bg-surface-raised pb-2 border-b border-line-subtle">
            <h2 id="menu-settings-title" className="text-base font-black text-ink-strong px-1">
              {t(locale, 'settings.title')}
            </h2>
            <button
              type="button"
              onClick={() => setSettingsOpen(false)}
              aria-label={t(locale, 'settings.close')}
              className="w-9 h-9 rounded-full bg-surface-sunken text-ink-muted hover:text-ink flex items-center justify-center shrink-0 active:scale-95 transition"
            >
              <Icon name="x" className="w-4 h-4" />
            </button>
          </div>
          <SettingsPanel
            save={save}
            locale={locale}
            hideHeading
            onSetLocale={onSetLocale}
            onToggleSound={() => onToggleSetting('sound')}
            onToggleHaptics={() => onToggleSetting('haptics')}
            onToggleMonochrome={() => onToggleSetting('monochrome')}
            onToggleHighContrast={() => onToggleSetting('highContrast')}
            onToggleRelaxed={() => onToggleSetting('relaxed')}
            onSetVolume={onSetVolume}
            onReset={() => { if (onReset()) setSettingsOpen(false); }}
            onToggleConsent={onToggleConsent}
            onExportSave={onExportSave}
            onDeleteCloud={onDeleteCloud}
            authUser={authUser}
            authBusy={authBusy}
            firebaseReady={firebaseReady}
            onSignInGoogle={onSignInGoogle}
            onSignOutGoogle={onSignOutGoogle}
            onSyncNow={onSyncNow}
          />
        </ModalDialog>
      )}

      <InstallBanner locale={locale} />

      {toast && (
        <div role="status" aria-live="polite" className="fixed left-1/2 bottom-4 z-toast -translate-x-1/2 bg-ink-strong text-ink-inverse font-extrabold text-sm px-4 py-2.5 rounded-2xl shadow-xl whitespace-nowrap">
          {toast.text}
        </div>
      )}
    </div>
  );
}

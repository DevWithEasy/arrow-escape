import React, { useEffect, useRef, useState } from 'react';
import { LEVELS } from '../game/levelConfigs.js';
import { CHAPTERS, getChapter } from '../game/chapters.js';
import { normaliseLocale, t } from '../game/i18n.js';
import { Icon } from './Icons.jsx';

const TIER_SIZE = 20;
const TIER_COUNT = Math.ceil(LEVELS.length / TIER_SIZE);

function LevelsGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="menuGlyphLevels" x1="3" y1="19" x2="21" y2="5" gradientUnits="userSpaceOnUse">
          <stop stopColor="#5eead4" />
          <stop offset="1" stopColor="#0ea5e9" />
        </linearGradient>
      </defs>
      <rect x="2.5" y="13" width="3.8" height="8" rx="1.9" fill="url(#menuGlyphLevels)" />
      <rect x="8.1" y="8" width="3.8" height="13" rx="1.9" fill="url(#menuGlyphLevels)" />
      <rect x="13.7" y="10.5" width="3.8" height="10.5" rx="1.9" fill="url(#menuGlyphLevels)" />
      <rect x="19.3" y="3.5" width="3.8" height="17.5" rx="1.9" fill="url(#menuGlyphLevels)" transform="translate(-1.6 0)" />
    </svg>
  );
}

function ChapterIcon({ id }) {
  if (id === 'meadow') {
    return (
      <svg viewBox="0 0 20 20" className="w-4 h-4 shrink-0" fill="none" aria-hidden="true">
        <path d="M16.8 3.2C8.5 3.2 3.2 6.6 3.2 12.5c0 2 1.3 3.6 3.2 4.2 5.2 1.4 10.4-3.6 10.4-13.5Z" fill="#4ade80" />
        <path d="M5.5 15.5c2-4 5.5-7 9.5-9" stroke="#dcfce7" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }
  if (id === 'river') {
    return (
      <svg viewBox="0 0 20 20" className="w-4 h-4 shrink-0" fill="none" aria-hidden="true">
        <path d="M2.5 7.5c2-1.8 4-1.8 6 0s4 1.8 6 0 2.5-1 3 0M2.5 12.5c2-1.8 4-1.8 6 0s4 1.8 6 0 2.5-1 3 0" stroke="#38bdf8" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    );
  }
  if (id === 'canyon') {
    return (
      <svg viewBox="0 0 20 20" className="w-4 h-4 shrink-0" fill="none" aria-hidden="true">
        <path d="M2 16 7.5 6l4 6.5L14 9l4 7H2Z" fill="#fbbf24" />
      </svg>
    );
  }
  if (id === 'summit') {
    return (
      <svg viewBox="0 0 20 20" className="w-4 h-4 shrink-0" fill="none" aria-hidden="true">
        <path d="M2 16 10 3l8 13H2Z" fill="#fb7185" />
        <path d="m7.2 7.7 2.8-4.7 2.8 4.7-1.6-1-1.2 1-1.2-1-1.6 1Z" fill="#fff1f2" />
      </svg>
    );
  }
  if (id === 'legend') {
    return (
      <svg viewBox="0 0 20 20" className="w-4 h-4 shrink-0" fill="none" aria-hidden="true">
        <path d="M3 15 4.8 6.5 10 10.5 15.2 6.5 17 15H3Z" fill="#fde047" />
        <rect x="3" y="16" width="14" height="2" rx="1" fill="#fbbf24" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 20 20" className="w-4 h-4 shrink-0" fill="none" aria-hidden="true">
      <circle cx="10" cy="10" r="7" fill="#2dd4bf" />
      <path d="M7 10.2 9.2 12.4 13.4 7.8" stroke="#042422" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function LevelSelector({ save, onStartLevel, continueIdx = 0, locale: localeProp }) {
  const locale = normaliseLocale(localeProp ?? save.locale);
  const [tier, setTier] = useState(() => Math.min(TIER_COUNT - 1, Math.max(0, Math.floor(continueIdx / TIER_SIZE))));
  useEffect(() => {
    setTier(Math.min(TIER_COUNT - 1, Math.max(0, Math.floor(continueIdx / TIER_SIZE))));
  }, [continueIdx]);
  const start = tier * TIER_SIZE;
  const end = Math.min(LEVELS.length, start + TIER_SIZE);
  const starsByLevel = save.stars || {};
  const totalStars = LEVELS.reduce((total, _, index) => total + (starsByLevel[index] || 0), 0);
  const visibleChapters = CHAPTERS.filter(ch => ch.to >= start + 1 && ch.from <= end);
  const tabRefs = useRef([]);

  /**
   * WAI-ARIA tabs pattern: only the active tab is in the tab order, and
   * Arrow keys / Home / End move between tabs. Moving focus also activates the
   * tab (automatic activation), which is the recommended behaviour for a
   * lightweight selector like this one.
   */
  function selectTier(index) {
    const clamped = Math.min(TIER_COUNT - 1, Math.max(0, index));
    setTier(clamped);
    tabRefs.current[clamped]?.focus();
  }
  function onTabKeyDown(event) {
    const key = event.key;
    if (key === 'ArrowRight') { event.preventDefault(); selectTier(tier + 1); }
    else if (key === 'ArrowLeft') { event.preventDefault(); selectTier(tier - 1); }
    else if (key === 'Home') { event.preventDefault(); selectTier(0); }
    else if (key === 'End') { event.preventDefault(); selectTier(TIER_COUNT - 1); }
  }

  return (
    <section className="menu-levels-card min-h-0">
      <div className="menu-levels-head">
        <h2 className="menu-levels-title">
          <LevelsGlyph />
          <span>{t(locale, 'menu.levels')}</span>
        </h2>
        <span className="menu-stars-pill tabular-nums">
          <span className="menu-stars-star" aria-hidden="true">★</span>
          <strong>{totalStars}</strong>
          <span>/ {LEVELS.length * 3}</span>
        </span>
        <span className="sr-only">
          {t(locale, 'menu.totalStars')}
          {totalStars} / {LEVELS.length * 3}
        </span>
      </div>
      <div
        className="menu-tier-tabs grid grid-cols-5"
        role="tablist"
        aria-label={t(locale, 'menu.tiers')}
        aria-orientation="horizontal"
        onKeyDown={onTabKeyDown}
      >
        {Array.from({ length: TIER_COUNT }, (_, index) => {
          const from = index * TIER_SIZE + 1;
          const to = Math.min(LEVELS.length, (index + 1) * TIER_SIZE);
          const active = tier === index;
          return (
            <button
              type="button"
              role="tab"
              id={`tier-tab-${index}`}
              aria-controls="tier-panel"
              aria-selected={active}
              aria-label={t(locale, 'menu.tierLabel', { from, to })}
              tabIndex={active ? 0 : -1}
              ref={element => { tabRefs.current[index] = element; }}
              key={index}
              onClick={() => setTier(index)}
              className={`menu-tier-tab tabular-nums min-h-11 min-w-11 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${active ? 'is-active' : ''}`}
            >
              {from}–{to}
            </button>
          );
        })}
      </div>
      <div
        id="tier-panel"
        className="menu-chapter-stack"
        role="tabpanel"
        aria-labelledby={`tier-tab-${tier}`}
        tabIndex={0}
      >
        {visibleChapters.map(ch => {
          const segStart = Math.max(start, ch.from - 1);
          const segEnd = Math.min(end, ch.to);
          const chapterNumber = CHAPTERS.indexOf(ch);
          return (
            <div key={ch.id} className={`menu-chapter-group ${ch.theme}`}>
              <div className="menu-chapter-banner">
                <span className="menu-chapter-icon">
                  <ChapterIcon id={ch.id} />
                </span>
                <span className="menu-chapter-name">{t(locale, `chapter.${ch.id}`)}</span>
                <span className="menu-chapter-meta tabular-nums">
                  {ch.id === 'tutorial'
                    ? t(locale, 'chapter.tutorialBadge')
                    : t(locale, 'chapter.badge', { number: chapterNumber })}
                  {' · '}
                  {t(locale, 'menu.chapterRange', { from: segStart + 1, to: segEnd })}
                </span>
              </div>
              <div className="menu-level-grid grid grid-cols-5">
                {LEVELS.slice(segStart, segEnd).map((cfg, offset) => {
                  const index = segStart + offset;
                  const locked = index > save.unlocked;
                  const current = index === continueIdx;
                  const stars = starsByLevel[index] || 0;
                  const isRescue = Boolean(cfg.animal);
                  return (
                    <button
                      type="button"
                      key={index}
                      disabled={locked}
                      onClick={() => onStartLevel(index)}
                      aria-label={locked ? t(locale, 'menu.levelLocked', { level: index + 1 }) : t(locale, 'menu.levelLabel', { level: index + 1 })}
                      title={`${t(locale, `chapter.${ch.id}`)} — ${t(locale, 'menu.levelLabel', { level: index + 1 })}`}
                      className={`menu-level-tile min-h-11 min-w-11 ${locked ? 'is-locked' : current ? 'is-current' : 'is-unlocked'} ${isRescue ? 'is-rescue' : ''}`}
                    >
                      {isRescue && (
                        <span className="menu-rescue-tag" aria-hidden="true">
                          <Icon name="heart" className="w-2.5 h-2.5" />
                        </span>
                      )}
                      {locked ? (
                        <Icon name="lock" className="w-4 h-4" />
                      ) : (
                        <>
                          <span className="text-base leading-none tabular-nums">{index + 1}</span>
                          <span className="menu-level-stars flex" aria-label={t(locale, 'common.stars', { stars, max: 3 })}>
                            {[1, 2, 3].map(star => (
                              <span
                                key={star}
                                className={
                                  star <= stars
                                    ? current
                                      ? 'text-ink-inverse text-2xs'
                                      : 'text-warning text-2xs'
                                    : current
                                      ? 'text-ink-inverse opacity-35 text-2xs'
                                      : 'text-line-strong text-2xs'
                                }
                              >
                                ★
                              </span>
                            ))}
                          </span>
                        </>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

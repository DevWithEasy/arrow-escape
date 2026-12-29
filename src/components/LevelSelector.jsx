import React, { useEffect, useRef, useState } from 'react';
import { LEVELS } from '../game/levelConfigs.js';
import { CHAPTERS, getChapter } from '../game/chapters.js';
import { normaliseLocale, t } from '../game/i18n.js';
import { Icon } from './Icons.jsx';

const TIER_SIZE = 20;
const TIER_COUNT = Math.ceil(LEVELS.length / TIER_SIZE);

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
    <section className="ui-surface p-4 min-h-0">
      <div className="flex items-center justify-between gap-2 mb-3">
        <h2 className="text-sm font-black tracking-tight text-ink-strong">{t(locale, 'menu.levels')}</h2>
        <span className="text-xs font-bold text-ink-muted whitespace-nowrap">
          {t(locale, 'menu.totalStars')} <strong className="text-ink-strong">{totalStars} / {LEVELS.length * 3} ★</strong>
        </span>
      </div>
      <div
        className="grid grid-cols-5 gap-1 p-1 rounded-xl bg-surface-sunken mb-2"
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
              className={`min-h-11 min-w-11 px-1 rounded-lg text-xs font-extrabold transition active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                active ? 'bg-ink-strong text-ink-inverse shadow-sm' : 'text-ink-muted hover:text-ink-strong'
              }`}
            >
              {from}–{to}
            </button>
          );
        })}
      </div>
      {/* Chapter context for the visible range — keeps the 20-level tabs but
          tells the player which named chapter they are browsing. */}
      <div className="mb-3 flex flex-wrap items-center gap-1.5">
        {visibleChapters.map(ch => (
          <span key={ch.id} className="ui-chip !py-0.5 !text-2xs" style={{ color: ch.accent, borderColor: ch.accent }}>
            {ch.id === 'tutorial' ? t(locale, 'chapter.tutorialBadge') : t(locale, 'chapter.badge', { number: CHAPTERS.indexOf(ch) - 1 })} · {t(locale, `chapter.${ch.id}`)}
          </span>
        ))}
      </div>
      <div
        id="tier-panel"
        className="grid grid-cols-5 gap-2"
        role="tabpanel"
        aria-labelledby={`tier-tab-${tier}`}
        tabIndex={0}
      >
        {LEVELS.slice(start, end).map((_, offset) => {
          const index = start + offset;
          const locked = index > save.unlocked;
          const current = index === continueIdx;
          const stars = starsByLevel[index] || 0;
          const chapter = getChapter(index);
          return (
            <button
              type="button"
              key={index}
              disabled={locked}
              onClick={() => onStartLevel(index)}
              aria-label={locked ? t(locale, 'menu.levelLocked', { level: index + 1 }) : t(locale, 'menu.levelLabel', { level: index + 1 })}
              title={`${t(locale, `chapter.${chapter.id}`)} — ${t(locale, 'menu.levelLabel', { level: index + 1 })}`}
              className={`relative min-h-12 min-w-11 rounded-lg font-extrabold flex flex-col items-center justify-center transition active:scale-90 border ${
                locked
                  ? 'bg-surface-sunken border-line-subtle text-ink-faint'
                  : current
                    ? 'bg-ink-strong border-ink-strong text-ink-inverse shadow-md'
                    : 'bg-surface-raised border-line-subtle text-ink-strong hover:border-line-strong'
              }`}
            >
              {locked ? (
                <Icon name="lock" className="w-3.5 h-3.5" />
              ) : (
                <>
                  <span className="text-xs leading-none">{index + 1}</span>
                  <span className="flex mt-1" aria-label={t(locale, 'common.stars', { stars, max: 3 })}>
                    {[1, 2, 3].map(star => (
                      <span
                        key={star}
                        className={
                          star <= stars
                            ? 'text-warning text-2xs'
                            : current
                              ? 'text-ink-inverse opacity-25 text-2xs'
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
    </section>
  );
}

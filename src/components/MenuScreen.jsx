import React, { useState } from 'react';
import { LEVELS } from '../game/levelConfigs.js';
import { formatGiftCooldown, getGiftStatus } from '../game/economy.js';
import { ACHIEVEMENTS, achievementProgress } from '../game/achievements.js';
import { formatDuration, normaliseLocale, t } from '../game/i18n.js';
import { Icon } from './Icons.jsx';
import { LevelSelector } from './LevelSelector.jsx';
import { SettingsPanel } from './SettingsPanel.jsx';
import { ModalDialog } from './ModalDialog.jsx';

function BrandMark() {
  return (
    <svg viewBox="0 0 88 88" className="w-16 h-16 mx-auto" fill="none" aria-hidden="true">
      <rect x="2" y="2" width="84" height="84" rx="22" fill="var(--ink-strong)" />
      <path
        d="M24 62 V38 Q24 30 32 30 H58"
        stroke="var(--ink-inverse)"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <polygon points="69,30 55,21 55,39" fill="var(--ink-inverse)" />
      <path
        d="M64 44 V56 Q64 64 56 64 H38"
        stroke="var(--chapter-accent, var(--accent))"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <polygon points="29,64 41,57 41,71" fill="var(--chapter-accent, var(--accent))" />
    </svg>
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

  return (
    <div className={`h-[100dvh] flex flex-col overflow-hidden bg-surface-canvas text-ink relative ${highContrast ? 'high-contrast' : ''}`}>
      <div className="pointer-events-none absolute inset-0 dot-bg opacity-45" aria-hidden="true" />
      <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[520px] h-[260px] rounded-full bg-line-subtleSoft blur-3xl" aria-hidden="true" />

      {/* Top utility bar */}
      <header className="relative z-raised shrink-0 w-full max-w-md mx-auto px-4 pt-[max(0.875rem,env(safe-area-inset-top))] pb-2 flex items-center justify-between gap-2">
        <div className="ui-chip">
          <Icon name="star" className="w-3.5 h-3.5 text-warning" />
          <span>{totalStars}</span>
          <span className="text-ink-faint font-bold">/ {LEVELS.length * 3}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleSound}
            aria-label={save.sound ? t(locale, 'menu.soundOn') : t(locale, 'menu.soundOff')}
            className="ui-icon-btn !w-10 !h-10"
          >
            <Icon name={save.sound ? 'soundOn' : 'soundOff'} className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setAchievementsOpen(true)}
            aria-label={t(locale, 'menu.achievements')}
            className="ui-icon-btn !w-10 !h-10"
          >
            <Icon name="trophy" className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            aria-label={t(locale, 'menu.settings')}
            className="ui-icon-btn !w-10 !h-10"
          >
            <Icon name="gear" className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onReset}
            aria-label={t(locale, 'menu.resetProgress')}
            className="ui-icon-btn !w-10 !h-10 hover:!text-danger hover:!border-danger"
          >
            <Icon name="restart" className="w-4 h-4" />
          </button>
        </div>
      </header>

      <main className="relative z-raised flex-1 min-h-0 w-full max-w-md mx-auto px-4 pb-[max(1rem,env(safe-area-inset-bottom))] space-y-4 overflow-y-auto no-scrollbar">
        {/* Hero */}
        <section className="text-center pt-2 pb-1">
          <BrandMark />
          <h1 className="text-3xl font-black tracking-tight text-ink-strong mt-3 leading-none">{t(locale, 'app.title')}</h1>
          <p className="ui-label mt-2">{t(locale, 'app.tagline')}</p>
        </section>

        {/* Primary Play Actions */}
        <section className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={() => onStartLevel(continueIdx)}
            className="ui-btn ui-btn-primary !min-h-14 w-full !text-md py-3.5 px-5"
          >
            <Icon name="play" className="w-5 h-5" />
            <span>{t(locale, 'menu.play', { level: continueIdx + 1 })}</span>
          </button>

          {/* Daily Challenge: one deterministic board per local calendar day. */}
          <button
            type="button"
            onClick={() => onStartDaily()}
            className={`ui-btn w-full !min-h-12 text-sm py-2.5 px-3 ${
              daily.playedToday
                ? 'bg-surface-sunken border border-line-subtle text-ink-faint'
                : 'bg-accent-soft border border-accent text-ink-strong shadow-sm'
            }`}
          >
            <Icon name="calendar" className="w-4 h-4 shrink-0" />
            <span className="truncate">{t(locale, 'daily.title')}</span>
            {daily.streak > 0 && (
              <span className="text-2xs font-black bg-surface-sunken text-ink-muted px-1.5 py-0.5 rounded-full shrink-0">
                {t(locale, 'daily.streak', { count: daily.streak })}
              </span>
            )}
            <span className="text-2xs font-bold text-ink-faint shrink-0">
              {daily.playedToday ? t(locale, 'menu.dailyDone') : t(locale, 'daily.play')}
            </span>
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => onStartEndless(1)}
              className="ui-btn ui-btn-secondary !min-h-12 text-sm py-2.5 px-3"
            >
              <Icon name="wand" className="w-4 h-4 text-ink-muted" />
              <span>{t(locale, 'menu.endless')}</span>
              {save.endlessBest > 0 && (
                <span className="text-2xs font-black bg-surface-sunken text-ink-muted px-1.5 py-0.5 rounded-full">
                  {save.endlessBest}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onClaimGift}
              disabled={!giftStatus.available}
              aria-label={giftStatus.available ? t(locale, 'menu.freeGift') : t(locale, 'menu.giftCooldown', { time: formatGiftCooldown(giftStatus.remaining) })}
              className={`ui-btn !min-h-12 text-sm px-3 py-2.5 ${
                giftStatus.available
                  ? 'bg-warning-soft border border-warning text-warning-ink shadow-sm'
                  : 'bg-surface-sunken border border-line-subtle text-ink-faint cursor-default'
              }`}
            >
              <Icon name="gift" className={`w-4 h-4 shrink-0 ${giftStatus.available ? 'text-warning' : 'text-ink-faint'}`} />
              <span className="truncate">
                {giftStatus.available ? t(locale, 'menu.freeGift') : formatGiftCooldown(giftStatus.remaining)}
              </span>
            </button>
          </div>

          <button type="button" onClick={onReplayTutorial} className="ui-btn ui-btn-secondary !min-h-11 w-full text-xs py-2">
            {t(locale, 'menu.replayTutorial')}
          </button>

          {/* Minimal Power-up Strip */}
          <div className="flex items-center justify-around rounded-xl bg-surface-raised border border-line-subtle py-2.5 px-2 text-xs font-extrabold text-ink">
            <span className="inline-flex items-center gap-1.5">
              <Icon name="bulb" className="w-4 h-4 text-warning" />
              <span>{t(locale, 'power.hint')}</span>
              <strong className="text-ink-strong">×{save.powerups.hint}</strong>
            </span>
            <span className="h-3.5 w-px bg-line-subtle" aria-hidden="true" />
            <span className="inline-flex items-center gap-1.5">
              <Icon name="eraser" className="w-4 h-4 text-ink-muted" />
              <span>{t(locale, 'power.eraser')}</span>
              <strong className="text-ink-strong">×{save.powerups.eraser}</strong>
            </span>
            <span className="h-3.5 w-px bg-line-subtle" aria-hidden="true" />
            <span className="inline-flex items-center gap-1.5">
              <Icon name="wand" className="w-4 h-4 text-ink-muted" />
              <span>{t(locale, 'power.wand')}</span>
              <strong className="text-ink-strong">×{save.powerups.wand}</strong>
            </span>
          </div>
        </section>

        {/* Level Selector */}
        <LevelSelector save={save} onStartLevel={onStartLevel} continueIdx={continueIdx} locale={locale} />

        {/* Concise Rules */}
        <footer className="rounded-xl border border-line-subtle bg-surface-raised px-4 py-3 text-xs font-semibold text-ink-muted leading-relaxed text-center">
          {t(locale, 'app.rules')}
        </footer>
      </main>

      {achievementsOpen && (
        <ModalDialog labelledBy="menu-achievements-title" className="max-w-sm max-h-[90dvh] overflow-y-auto">
          <h2 id="menu-achievements-title" className="text-base font-black text-ink-strong mb-2">
            {t(locale, 'achievements.title')}
          </h2>
          <AchievementsPanel save={save} unlocked={unlocked} locale={locale} />
          <button type="button" onClick={() => setAchievementsOpen(false)} className="ui-btn ui-btn-primary w-full mt-3 rounded-md py-2">
            {t(locale, 'common.close')}
          </button>
        </ModalDialog>
      )}

      {settingsOpen && (
        <ModalDialog labelledBy="menu-settings-title" className="max-w-sm max-h-[90dvh] overflow-y-auto">
          <h2 id="menu-settings-title" className="sr-only">{t(locale, 'settings.title')}</h2>
          <SettingsPanel
            save={save}
            locale={locale}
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
          />
          <button type="button" onClick={() => setSettingsOpen(false)} className="ui-btn ui-btn-primary w-full mt-3 rounded-md py-2">
            {t(locale, 'settings.close')}
          </button>
        </ModalDialog>
      )}

      {toast && (
        <div role="status" aria-live="polite" className="fixed left-1/2 bottom-4 z-toast -translate-x-1/2 bg-ink-strong text-ink-inverse font-extrabold text-sm px-4 py-2.5 rounded-2xl shadow-xl whitespace-nowrap">
          {toast.text}
        </div>
      )}
    </div>
  );
}

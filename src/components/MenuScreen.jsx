import React from 'react';
import { LEVELS } from '../game/levelConfigs.js';
import { formatGiftCooldown, getGiftStatus } from '../game/economy.js';
import { Icon } from './Icons.jsx';
import { LevelSelector } from './LevelSelector.jsx';

function BrandMark() {
  return (
    <svg viewBox="0 0 88 88" className="w-16 h-16 mx-auto" fill="none" aria-hidden="true">
      <rect x="2" y="2" width="84" height="84" rx="22" fill="#0f172a" />
      <path
        d="M24 62 V38 Q24 30 32 30 H58"
        stroke="#ffffff"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <polygon points="69,30 55,21 55,39" fill="#ffffff" />
      <path
        d="M64 44 V56 Q64 64 56 64 H38"
        stroke="#94a3b8"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <polygon points="29,64 41,57 41,71" fill="#94a3b8" />
    </svg>
  );
}

export function MenuScreen({ save, clock, onStartLevel, onStartEndless, onClaimGift, onToggleSound, onReset, toast, highContrast = false }) {
  const continueIdx = Math.min(Math.max(0, save.lastPlayed ?? save.unlocked), save.unlocked, LEVELS.length - 1);
  const giftStatus = getGiftStatus(save, clock);
  const starsByLevel = save.stars || {};
  const totalStars = LEVELS.reduce((total, _, index) => total + (starsByLevel[index] || 0), 0);

  return (
    <div className={`h-[100dvh] flex flex-col overflow-hidden bg-slate-100/90 text-slate-900 relative ${highContrast ? 'high-contrast' : ''}`}>
      <div className="pointer-events-none absolute inset-0 dot-bg opacity-45" aria-hidden="true" />
      <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[520px] h-[260px] rounded-full bg-slate-200/70 blur-3xl" aria-hidden="true" />
      {/* Top utility bar */}
      <header className="relative z-10 shrink-0 w-full max-w-md mx-auto px-4 pt-[max(0.875rem,env(safe-area-inset-top))] pb-2 flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-white border border-slate-200 px-3 py-1.5 shadow-sm text-xs font-extrabold text-slate-700">
          <Icon name="star" className="w-3.5 h-3.5 text-amber-500" />
          <span>{totalStars}</span>
          <span className="text-slate-400 font-bold">/ {LEVELS.length * 3}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleSound}
            aria-label={save.sound ? 'Sound On' : 'Sound Off'}
            className="w-10 h-10 rounded-full bg-white border border-slate-200 text-slate-700 shadow-sm flex items-center justify-center active:scale-95 transition hover:border-slate-300"
          >
            <Icon name={save.sound ? 'soundOn' : 'soundOff'} className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onReset}
            aria-label="Reset progress"
            className="w-10 h-10 rounded-full bg-white border border-slate-200 text-slate-700 shadow-sm flex items-center justify-center active:scale-95 transition hover:border-rose-300 hover:text-rose-600"
          >
            <Icon name="restart" className="w-4 h-4" />
          </button>
        </div>
      </header>

      <main className="relative z-10 flex-1 min-h-0 w-full max-w-md mx-auto px-4 pb-[max(1rem,env(safe-area-inset-bottom))] space-y-4 overflow-y-auto no-scrollbar">
        {/* Hero */}
        <section className="text-center pt-2 pb-1">
          <BrandMark />
          <h1 className="text-3xl font-black tracking-tight text-slate-900 mt-3 leading-none">Arrow Escape</h1>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400 mt-2">
            Untangle the maze
          </p>
        </section>

        {/* Primary Play Actions */}
        <section className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={() => onStartLevel(continueIdx)}
            className="min-h-14 w-full bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-base py-3.5 px-5 rounded-2xl shadow-lg shadow-slate-900/15 active:scale-[.985] transition flex items-center justify-center gap-2.5"
          >
            <Icon name="play" className="w-5 h-5" />
            <span>Play — Level {continueIdx + 1}</span>
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => onStartEndless(1)}
              className="min-h-12 bg-white border border-slate-200 hover:border-slate-400 text-slate-900 font-extrabold text-sm py-2.5 px-3 rounded-2xl shadow-sm active:scale-[.98] transition flex items-center justify-center gap-1.5"
            >
              <Icon name="wand" className="w-4 h-4 text-slate-700" />
              <span>Endless</span>
              {save.endlessBest > 0 && (
                <span className="text-[10px] font-black bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded-full">
                  {save.endlessBest}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onClaimGift}
              disabled={!giftStatus.available}
              aria-label={giftStatus.available ? 'Claim free gift' : `Next gift in ${formatGiftCooldown(giftStatus.remaining)}`}
              className={`min-h-12 rounded-2xl px-3 py-2.5 font-extrabold text-sm border transition active:scale-[.98] flex items-center justify-center gap-1.5 ${
                giftStatus.available
                  ? 'bg-amber-50 border-amber-300 text-amber-900 shadow-sm hover:bg-amber-100'
                  : 'bg-slate-50 border-slate-200 text-slate-400 cursor-default'
              }`}
            >
              <Icon name="gift" className={`w-4 h-4 shrink-0 ${giftStatus.available ? 'text-amber-600' : 'text-slate-400'}`} />
              <span className="truncate">
                {giftStatus.available ? 'Free Gift' : formatGiftCooldown(giftStatus.remaining)}
              </span>
            </button>
          </div>

          {/* Minimal Power-up Strip */}
          <div className="flex items-center justify-around rounded-2xl bg-white border border-slate-200/80 py-2.5 px-2 text-xs font-extrabold text-slate-700">
            <span className="inline-flex items-center gap-1.5">
              <Icon name="bulb" className="w-4 h-4 text-amber-500" />
              <span>Hint</span>
              <strong className="text-slate-900">×{save.powerups.hint}</strong>
            </span>
            <span className="h-3.5 w-px bg-slate-200" aria-hidden="true" />
            <span className="inline-flex items-center gap-1.5">
              <Icon name="eraser" className="w-4 h-4 text-slate-600" />
              <span>Eraser</span>
              <strong className="text-slate-900">×{save.powerups.eraser}</strong>
            </span>
            <span className="h-3.5 w-px bg-slate-200" aria-hidden="true" />
            <span className="inline-flex items-center gap-1.5">
              <Icon name="wand" className="w-4 h-4 text-slate-600" />
              <span>Wand</span>
              <strong className="text-slate-900">×{save.powerups.wand}</strong>
            </span>
          </div>
        </section>

        {/* Level Selector */}
        <LevelSelector save={save} onStartLevel={onStartLevel} continueIdx={continueIdx} />

        {/* Concise Rules */}
        <footer className="rounded-2xl border border-slate-200/80 bg-white/80 px-4 py-3 text-[11px] font-semibold text-slate-500 leading-relaxed text-center">
          Tap an arrow with a clear path to slide it out · Blocked taps cost a heart · Pinch or scroll to zoom, drag to pan
        </footer>
      </main>

      {toast && (
        <div role="status" aria-live="polite" className="fixed left-1/2 bottom-4 z-50 -translate-x-1/2 bg-slate-900 text-white font-extrabold text-sm px-4 py-2.5 rounded-2xl shadow-xl whitespace-nowrap">
          {toast.text}
        </div>
      )}
    </div>
  );
}

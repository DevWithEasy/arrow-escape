import React from 'react';
import { LEVELS } from '../game/levelConfigs.js';
import { formatGiftCooldown, getGiftStatus } from '../game/economy.js';
import { Icon } from './Icons.jsx';
import { LevelSelector } from './LevelSelector.jsx';

export function MenuScreen({ save, clock, onStartLevel, onStartEndless, onClaimGift, onToggleSound, onReset, toast, highContrast = false }) {
  const continueIdx = Math.min(Math.max(0, save.lastPlayed ?? save.unlocked), save.unlocked, LEVELS.length - 1);
  const giftStatus = getGiftStatus(save, clock);
  return (
    <div className={`h-[100dvh] flex flex-col overflow-hidden bg-gradient-to-b from-blue-600 via-blue-500 to-cyan-400 ${highContrast ? 'high-contrast' : ''}`}>
      <div className="flex-1 min-h-0 w-full max-w-md mx-auto px-3 pt-[max(1rem,env(safe-area-inset-top))] pb-3 space-y-3 overflow-y-auto no-scrollbar">
        <div className="text-center text-white">
          <h1 className="text-3xl font-black drop-shadow-sm tracking-tight">Arrow Escape</h1>
          <p className="text-blue-100 text-xs font-bold mt-1">Untangle the maze · free every arrow</p>
        </div>

        <div className="bg-white rounded-3xl shadow-xl p-4 flex flex-col gap-3">
          <button onClick={() => onStartLevel(continueIdx)} className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-extrabold text-lg py-3.5 rounded-2xl shadow-lg active:scale-[.98] transition flex items-center justify-center gap-2">
            <Icon name="play" className="w-5 h-5" /> Play — Level {continueIdx + 1}
          </button>
          <button onClick={() => onStartEndless(1)} className="w-full bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-extrabold text-lg py-3.5 rounded-2xl shadow-lg active:scale-[.98] transition flex items-center justify-center gap-2">
            <Icon name="wand" className="w-5 h-5" /> Endless Mode {save.endlessBest > 0 && <span className="text-sm font-bold bg-white/25 px-2 py-0.5 rounded-full">Best {save.endlessBest}</span>}
          </button>
          <div className="grid grid-cols-3 gap-2 text-center text-xs font-bold text-slate-600">
            <div className="bg-blue-50 rounded-xl py-2"><Icon name="bulb" className="w-5 h-5 mx-auto text-amber-500" />Hint ×{save.powerups.hint}</div>
            <div className="bg-blue-50 rounded-xl py-2"><Icon name="eraser" className="w-5 h-5 mx-auto text-pink-500" />Eraser ×{save.powerups.eraser}</div>
            <div className="bg-blue-50 rounded-xl py-2"><Icon name="wand" className="w-5 h-5 mx-auto text-violet-500" />Wand ×{save.powerups.wand}</div>
          </div>
          <button onClick={onClaimGift} disabled={!giftStatus.available} aria-label={giftStatus.available ? 'Claim free gift' : `Next gift in ${formatGiftCooldown(giftStatus.remaining)}`} className="w-full bg-gradient-to-r from-amber-400 to-orange-500 disabled:from-slate-200 disabled:to-slate-300 text-white disabled:text-slate-500 font-extrabold py-2.5 px-3 rounded-2xl shadow-md active:scale-[.98] transition flex items-center gap-2 text-left">
            <Icon name="gift" className="w-6 h-6 shrink-0" />
            <span className="flex-1">
              <span className="block text-sm">{giftStatus.available ? 'Claim Free Gift' : `Next gift in ${formatGiftCooldown(giftStatus.remaining)}`}</span>
              {giftStatus.available && <span className="block text-[11px] font-semibold opacity-90">+2 Hint · +1 Eraser · +1 Wand</span>}
            </span>
          </button>
        </div>

        <LevelSelector save={save} onStartLevel={onStartLevel} continueIdx={continueIdx} />

        <div className="bg-white/15 rounded-3xl p-4 text-white text-sm font-semibold flex flex-col gap-2">
          <p>👆 Tap an arrow whose path ahead is clear to slide it out.</p>
          <p>❌ Blocked arrows cost a heart — you have 3 per level.</p>
          <p>🔍 Pinch / scroll to zoom, drag to pan. Use Hint, Eraser &amp; Wand wisely!</p>
        </div>

        <div className="flex gap-2 pb-[max(0.25rem,env(safe-area-inset-bottom))]">
          <button onClick={onToggleSound} className="flex-1 bg-white/20 text-white font-bold py-2.5 rounded-2xl flex items-center justify-center gap-2 active:scale-95 transition">
            <Icon name={save.sound ? 'soundOn' : 'soundOff'} className="w-5 h-5" /> Sound {save.sound ? 'On' : 'Off'}
          </button>
          <button onClick={onReset} className="flex-1 bg-white/20 text-white font-bold py-2.5 rounded-2xl flex items-center justify-center gap-2 active:scale-95 transition">
            <Icon name="restart" className="w-5 h-5" /> Reset
          </button>
        </div>
      </div>
      {toast && (
        <div role="status" aria-live="polite" className="fixed left-1/2 bottom-4 z-50 -translate-x-1/2 bg-slate-900 text-white font-extrabold text-sm px-4 py-2.5 rounded-2xl shadow-xl whitespace-nowrap">
          {toast.text}
        </div>
      )}
    </div>
  );
}

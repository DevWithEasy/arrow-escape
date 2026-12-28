import React from 'react';
import { HeartIcon, Icon } from './Icons.jsx';

export function GameHud({ mode, endlessN, levelIndex, hearts, score, sound, onPause, onToggleSound, onRestart, onFit, cleared, totalArrows, progress, moves, levelLabel, eraserMode }) {
  return <>
    <header className="shrink-0 bg-white/95 backdrop-blur border-b border-slate-100 px-3 py-2 flex items-center gap-2 z-20">
      <button onClick={onPause} className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center active:scale-90 transition" aria-label="Pause"><Icon name="back" className="w-5 h-5" /></button>
      <div className="bg-slate-500 text-white font-extrabold px-4 py-1.5 rounded-xl text-sm shadow-sm whitespace-nowrap tracking-wide">
        {mode === 'endless' ? `Endless ${endlessN}` : `Level ${levelIndex + 1}`}
      </div>
      <div className="flex items-center gap-0.5 ml-1" aria-label={`${hearts} hearts`}>
        {[0, 1, 2].map(i => <span key={i} className={i < hearts ? '' : 'animate-heart-lose'}><HeartIcon filled={i < hearts} className="w-6 h-6" /></span>)}
      </div>
      <div className="ml-auto flex items-center gap-1.5">
        <div className="flex items-center gap-1 bg-amber-50 text-amber-700 font-extrabold px-2 py-1 rounded-lg text-xs">★ {score}</div>
        <button onClick={onToggleSound} className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center active:scale-90 transition" aria-label="Sound"><Icon name={sound ? 'soundOn' : 'soundOff'} className="w-5 h-5" /></button>
        <button onClick={onRestart} className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center active:scale-90 transition" aria-label="Restart"><Icon name="restart" className="w-5 h-5" /></button>
        <button onClick={onFit} className="hidden sm:flex w-9 h-9 rounded-xl bg-slate-100 text-slate-700 items-center justify-center active:scale-90 transition" aria-label="Fit to screen"><Icon name="fit" className="w-5 h-5" /></button>
      </div>
    </header>

    <div className="shrink-0 px-3 pt-2 bg-white z-10">
      <div className="flex items-center gap-2">
        <span className="text-xs font-extrabold text-slate-500 whitespace-nowrap">{cleared}/{totalArrows} arrows</span>
        <div className="flex-1 h-2.5 bg-slate-100 rounded-full overflow-hidden">
          <div className="h-full bg-gradient-to-r from-emerald-400 to-green-500 rounded-full transition-all duration-500" style={{ width: `${progress * 100}%` }} />
        </div>
        <span className="text-[10px] font-extrabold text-slate-400 whitespace-nowrap">{moves} moves</span>
        <span className="hidden sm:block text-[11px] font-extrabold text-slate-400 whitespace-nowrap max-w-[38vw] truncate">{levelLabel}</span>
      </div>
      {eraserMode && <div className="mt-2 text-center text-xs font-extrabold text-pink-600 bg-pink-50 rounded-lg py-1 animate-pulse">🧽 Eraser active — tap ANY arrow to remove it</div>}
    </div>
  </>;
}

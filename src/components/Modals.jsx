import React from 'react';
import { LEVELS } from '../game/levelConfigs.js';
import { Confetti } from './Confetti.jsx';
import { HeartIcon, Icon } from './Icons.jsx';
import { SettingsPanel } from './SettingsPanel.jsx';

export function GameModals({ confetti, modal, revived, animal, hearts, score, moves, bestScore, winReward, mode, endlessN, levelIndex, onResume, onRestart, onMenu, onRevive, onNextLevel, save = {}, onToggleSound, onToggleHaptics, onToggleMonochrome, onToggleHighContrast, onToggleRelaxed, onReset }) {
  return <>
    {confetti && <Confetti />}
    {modal === 'pause' && (
      <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
        <div role="dialog" aria-modal="true" aria-labelledby="pause-title" className="animate-pop bg-white rounded-3xl shadow-2xl p-6 w-full max-w-sm max-h-[90dvh] overflow-y-auto text-center">
          <h2 id="pause-title" className="text-2xl font-black text-slate-800">Paused</h2>
          <p className="text-slate-500 font-semibold mt-1 mb-5">Take a breath. Your level is right here.</p>
          <div className="flex flex-col gap-2">
            <button autoFocus onClick={onResume} className="min-h-11 w-full bg-blue-600 text-white font-extrabold py-3 rounded-2xl shadow-lg">Resume</button>
            <button onClick={onRestart} className="min-h-11 w-full bg-slate-100 text-slate-700 font-extrabold py-3 rounded-2xl">Restart Level</button>
            <button onClick={onMenu} className="min-h-11 w-full bg-slate-100 text-slate-700 font-extrabold py-3 rounded-2xl">Menu</button>
          </div>
          <SettingsPanel
            save={save}
            onToggleSound={onToggleSound}
            onToggleHaptics={onToggleHaptics}
            onToggleMonochrome={onToggleMonochrome}
            onToggleHighContrast={onToggleHighContrast}
            onToggleRelaxed={onToggleRelaxed}
            onReset={onReset}
          />
        </div>
      </div>
    )}
    {modal === 'hearts' && (
      <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
        <div role="dialog" aria-modal="true" aria-labelledby="hearts-title" className="animate-pop bg-white rounded-3xl shadow-2xl p-6 w-full max-w-xs text-center">
          <div className="flex justify-center gap-1 mb-2"><HeartIcon filled={false} className="w-10 h-10" /><HeartIcon filled={false} className="w-10 h-10" /><HeartIcon filled={false} className="w-10 h-10" /></div>
          <h2 id="hearts-title" className="text-2xl font-black text-slate-800">Out of Hearts</h2>
          <p className="text-slate-500 font-semibold mt-1 mb-5">Too many wrong clicks! The arrows are still tangled.</p>
          <div className="flex flex-col gap-2">
            <button autoFocus onClick={onRevive} disabled={revived} className={`min-h-11 w-full font-extrabold py-3 rounded-2xl flex items-center justify-center gap-2 active:scale-[.98] transition ${revived ? 'bg-slate-100 text-slate-400' : 'bg-gradient-to-r from-pink-500 to-rose-500 text-white shadow-lg'}`}>
              <HeartIcon filled className="w-5 h-5" /> Revive (+2 Hearts) {revived && '(used)'}
            </button>
            <button onClick={onRestart} className="min-h-11 w-full bg-blue-600 text-white font-extrabold py-3 rounded-2xl flex items-center justify-center gap-2 active:scale-[.98] transition shadow-lg"><Icon name="restart" className="w-5 h-5" /> Retry Level</button>
            <button onClick={onMenu} className="min-h-11 w-full bg-slate-100 text-slate-700 font-extrabold py-3 rounded-2xl active:scale-[.98] transition">Menu</button>
          </div>
        </div>
      </div>
    )}
    {modal === 'complete' && (
      <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
        <div role="dialog" aria-modal="true" aria-labelledby="complete-title" className="animate-pop bg-white rounded-3xl shadow-2xl p-6 w-full max-w-xs max-h-[90dvh] overflow-y-auto text-center">
          <div className="w-16 h-16 mx-auto rounded-full bg-amber-100 flex items-center justify-center mb-2"><Icon name="trophy" className="w-9 h-9 text-amber-500" /></div>
          <h2 id="complete-title" className="text-2xl font-black text-slate-800">{animal ? 'Animal Rescued! 🎉' : 'Level Complete!'}</h2>
          <div className="flex justify-center gap-1 my-2">
            {[1, 2, 3].map(s => <span key={s} className={`text-3xl ${s <= Math.max(1, hearts) ? 'text-amber-400' : 'text-slate-200'}`}>★</span>)}
          </div>
          <p className="text-slate-500 font-bold text-sm">Score: <span className="text-amber-600">{score}</span> · Moves: {moves}</p>
          <p className="text-slate-500 font-semibold text-sm mt-1">Hearts left: {hearts} ❤️ · Best: {Math.max(bestScore, score)}</p>
          {winReward && <p className="text-emerald-600 font-extrabold text-sm mt-1">Milestone reward: +1 Hint 🎁</p>}
          {save.relaxed && <p className="text-sky-600 font-extrabold text-sm mt-1">Relaxed mode · no heart loss</p>}
          {animal && <p className="text-slate-500 font-semibold text-sm mt-1">The {animal} is free and happy!</p>}
          <div className="flex flex-col gap-2 mt-5">
            <button autoFocus onClick={onNextLevel} className="min-h-11 w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-extrabold py-3 rounded-2xl flex items-center justify-center gap-2 active:scale-[.98] transition shadow-lg">
              {mode === 'endless' ? `Next Endless (${endlessN + 1})` : levelIndex < LEVELS.length - 1 ? `Next Level (${levelIndex + 2})` : 'Finish'} <Icon name="arrowRight" className="w-5 h-5" />
            </button>
            <button onClick={onMenu} className="min-h-11 w-full bg-slate-100 text-slate-700 font-extrabold py-3 rounded-2xl active:scale-[.98] transition">Menu</button>
          </div>
        </div>
      </div>
    )}
  </>;
}

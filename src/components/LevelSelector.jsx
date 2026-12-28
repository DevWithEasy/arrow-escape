import React, { useEffect, useState } from 'react';
import { LEVELS } from '../game/levelConfigs.js';
import { Icon } from './Icons.jsx';

const TIER_SIZE = 20;
const TIER_COUNT = Math.ceil(LEVELS.length / TIER_SIZE);

export function LevelSelector({ save, onStartLevel, continueIdx = 0 }) {
  const [tier, setTier] = useState(() => Math.min(TIER_COUNT - 1, Math.max(0, Math.floor(continueIdx / TIER_SIZE))));
  useEffect(() => {
    setTier(Math.min(TIER_COUNT - 1, Math.max(0, Math.floor(continueIdx / TIER_SIZE))));
  }, [continueIdx]);
  const start = tier * TIER_SIZE;
  const end = Math.min(LEVELS.length, start + TIER_SIZE);
  const starsByLevel = save.stars || {};
  const totalStars = LEVELS.reduce((total, _, index) => total + (starsByLevel[index] || 0), 0);

  return (
    <div className="bg-white rounded-3xl shadow-xl p-4 min-h-0">
      <div className="flex items-center justify-between gap-2 mb-3">
        <h2 className="font-extrabold text-slate-800 flex items-center gap-2"><Icon name="star" className="w-5 h-5 text-amber-500" /> Levels</h2>
        <span className="text-xs font-extrabold text-slate-500 whitespace-nowrap">Total stars <strong className="text-amber-600">{totalStars} / {LEVELS.length * 3} ★</strong></span>
      </div>
      <div className="grid grid-cols-5 gap-1 mb-3" role="tablist" aria-label="Level tiers">
        {Array.from({ length: TIER_COUNT }, (_, index) => {
          const from = index * TIER_SIZE + 1;
          const to = Math.min(LEVELS.length, (index + 1) * TIER_SIZE);
          return <button
            type="button"
            role="tab"
            aria-selected={tier === index}
            aria-label={`Levels ${from} to ${to}`}
            key={index}
            onClick={() => setTier(index)}
            className={`min-h-11 min-w-11 px-1 rounded-xl text-[11px] font-extrabold transition active:scale-95 ${tier === index ? 'bg-blue-600 text-white shadow-md' : 'bg-slate-100 text-slate-600'}`}
          >{from}–{to}</button>;
        })}
      </div>
      <div className="grid grid-cols-5 gap-2" role="tabpanel" aria-label={`Levels ${start + 1} to ${end}`}>
        {LEVELS.slice(start, end).map((_, offset) => {
          const index = start + offset;
          const locked = index > save.unlocked;
          const stars = starsByLevel[index] || 0;
          return (
            <button
              type="button"
              key={index}
              disabled={locked}
              onClick={() => onStartLevel(index)}
              aria-label={`Level ${index + 1}${locked ? ', locked' : ''}`}
              className={`relative min-h-12 min-w-11 rounded-xl font-extrabold flex flex-col items-center justify-center transition active:scale-90 ${locked ? 'bg-slate-100 text-slate-300' : index === continueIdx ? 'bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-md ring-2 ring-amber-200' : 'bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-sm'}`}
            >
              {locked ? <Icon name="lock" className="w-4 h-4" /> : <>
                <span className="text-xs leading-none">{index + 1}</span>
                <span className="flex mt-1" aria-label={`${stars} of 3 stars`}>{[1, 2, 3].map(star => <span key={star} className={star <= stars ? 'text-amber-300 text-[9px]' : 'text-white/30 text-[9px]'}>★</span>)}</span>
              </>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

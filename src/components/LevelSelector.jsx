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
    <section className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-4 min-h-0">
      <div className="flex items-center justify-between gap-2 mb-3">
        <h2 className="text-sm font-black tracking-tight text-slate-900">Levels</h2>
        <span className="text-[11px] font-bold text-slate-500 whitespace-nowrap">
          Total stars <strong className="text-slate-900">{totalStars} / {LEVELS.length * 3} ★</strong>
        </span>
      </div>
      <div className="grid grid-cols-5 gap-1 p-1 rounded-2xl bg-slate-100 mb-3" role="tablist" aria-label="Level tiers">
        {Array.from({ length: TIER_COUNT }, (_, index) => {
          const from = index * TIER_SIZE + 1;
          const to = Math.min(LEVELS.length, (index + 1) * TIER_SIZE);
          const active = tier === index;
          return (
            <button
              type="button"
              role="tab"
              aria-selected={active}
              aria-label={`Levels ${from} to ${to}`}
              key={index}
              onClick={() => setTier(index)}
              className={`min-h-9 min-w-11 px-1 rounded-xl text-[11px] font-extrabold transition active:scale-95 ${
                active ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {from}–{to}
            </button>
          );
        })}
      </div>
      <div className="grid grid-cols-5 gap-2" role="tabpanel" aria-label={`Levels ${start + 1} to ${end}`}>
        {LEVELS.slice(start, end).map((_, offset) => {
          const index = start + offset;
          const locked = index > save.unlocked;
          const current = index === continueIdx;
          const stars = starsByLevel[index] || 0;
          return (
            <button
              type="button"
              key={index}
              disabled={locked}
              onClick={() => onStartLevel(index)}
              aria-label={`Level ${index + 1}${locked ? ', locked' : ''}`}
              className={`relative min-h-12 min-w-11 rounded-xl font-extrabold flex flex-col items-center justify-center transition active:scale-90 border ${
                locked
                  ? 'bg-slate-50 border-slate-100 text-slate-300'
                  : current
                    ? 'bg-slate-900 border-slate-900 text-white shadow-md'
                    : 'bg-white border-slate-200 text-slate-900 hover:border-slate-400'
              }`}
            >
              {locked ? (
                <Icon name="lock" className="w-3.5 h-3.5" />
              ) : (
                <>
                  <span className="text-xs leading-none">{index + 1}</span>
                  <span className="flex mt-1" aria-label={`${stars} of 3 stars`}>
                    {[1, 2, 3].map(star => (
                      <span
                        key={star}
                        className={
                          star <= stars
                            ? 'text-amber-400 text-[9px]'
                            : current
                              ? 'text-white/25 text-[9px]'
                              : 'text-slate-200 text-[9px]'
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

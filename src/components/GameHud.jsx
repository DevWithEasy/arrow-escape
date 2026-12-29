import React from 'react';
import { HeartIcon, Icon } from './Icons.jsx';
import { t } from '../game/i18n.js';

export function GameHud({
  mode, endlessN, levelIndex, hearts, score, sound, onPause, onToggleSound,
  onRestart, onFit, cleared, totalArrows, progress, moves, levelLabel,
  eraserMode, canUndo, onUndo, chapter, locale = 'en',
}) {
  return (
    <>
      <header className="shrink-0 bg-surface-raisedT backdrop-blur border-b border-line-subtle px-3 py-2 flex items-center gap-2 z-sticky">
        <button onClick={onPause} className="ui-icon-btn !w-9 !h-9 !rounded-md" aria-label={t(locale, 'hud.pause')}>
          <Icon name="back" className="w-5 h-5" />
        </button>
        <div className="bg-ink-strong text-ink-inverse font-extrabold px-4 py-1.5 rounded-md text-sm shadow-sm whitespace-nowrap tracking-wide">
          {mode === 'endless'
            ? t(locale, 'hud.endless', { round: endlessN })
            : t(locale, 'hud.level', { level: levelIndex + 1 })}
        </div>
        <div className="flex items-center gap-0.5 ml-1" aria-label={t(locale, 'hud.hearts', { hearts })}>
          {[0, 1, 2].map(i => (
            <span key={i} className={i < hearts ? '' : 'animate-heart-lose'}>
              <HeartIcon filled={i < hearts} className="w-6 h-6" />
            </span>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-1.5">
          <div className="flex items-center gap-1 bg-warning-soft text-warning font-extrabold px-2 py-1 rounded-sm text-xs">
            ★ {score}
          </div>
          <button onClick={onToggleSound} className="ui-icon-btn !w-9 !h-9 !rounded-md" aria-label={t(locale, 'hud.sound')}>
            <Icon name={sound ? 'soundOn' : 'soundOff'} className="w-5 h-5" />
          </button>
          <button onClick={onRestart} className="ui-icon-btn !w-9 !h-9 !rounded-md" aria-label={t(locale, 'hud.restart')}>
            <Icon name="restart" className="w-5 h-5" />
          </button>
          <button onClick={onFit} className="ui-icon-btn hidden sm:inline-flex !w-9 !h-9 !rounded-md" aria-label={t(locale, 'hud.fit')}>
            <Icon name="fit" className="w-5 h-5" />
          </button>
        </div>
      </header>

      <div className="shrink-0 px-3 pt-2 bg-surface-raised z-raised">
        <div className="flex items-center gap-2">
          <span className="text-xs font-extrabold text-ink-muted whitespace-nowrap">{t(locale, 'hud.arrows', { cleared, total: totalArrows })}</span>
          <div className="flex-1 h-2.5 bg-surface-sunken rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{ width: `${progress * 100}%`, background: `linear-gradient(90deg, var(--chapter-accent, var(--accent)), var(--success))` }}
            />
          </div>
          <span className="text-2xs font-extrabold text-ink-faint whitespace-nowrap">{t(locale, 'hud.moves', { moves })}</span>
          {canUndo && (
            <button
              type="button"
              onClick={onUndo}
              aria-label={t(locale, 'hud.undo')}
              className="shrink-0 flex items-center gap-1 rounded-sm bg-surface-sunken px-2 py-1 text-2xs font-extrabold text-ink active:scale-95 transition"
            >
              <Icon name="undo" className="w-3.5 h-3.5" />{t(locale, 'hud.undoShort')}
            </button>
          )}
          {chapter && (
            <span className="hidden md:block text-2xs font-extrabold text-ink-faint whitespace-nowrap max-w-[26vw] truncate">
              {chapter.name}
            </span>
          )}
          <span className="hidden sm:block text-xs font-extrabold text-ink-faint whitespace-nowrap max-w-[30vw] truncate">{levelLabel}</span>
        </div>
        {eraserMode && (
          <div className="mt-2 text-center text-xs font-extrabold text-danger-ink bg-danger-soft rounded-md py-1 animate-pulse">
            {t(locale, 'hud.eraserActive')}
          </div>
        )}
      </div>
    </>
  );
}

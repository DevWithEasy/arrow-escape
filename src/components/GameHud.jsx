import React from 'react';
import { HeartIcon, Icon } from './Icons.jsx';
import { TUTORIAL_LEVEL_COUNT } from '../game/tutorialLevels.js';
import { t } from '../game/i18n.js';

export function GameHud({
  mode, endlessN, levelIndex, hearts, score, sound, onPause, onToggleSound,
  onRestart, onFit, cleared, totalArrows, progress, moves, levelLabel,
  eraserMode, canUndo, onUndo, chapter, locale = 'en',
}) {
  return (
    <>
      <header className="game-hud w-full max-w-4xl mx-auto shrink-0 flex items-center gap-2 z-sticky">
        <button onClick={onPause} className="ui-icon-btn game-icon-btn" aria-label={t(locale, 'hud.pause')}>
          <Icon name="back" className="w-5 h-5" />
        </button>
        <div className="game-level-pill tabular-nums">
          <span className="game-level-dot" aria-hidden="true" />
          <span>
            {mode === 'endless'
              ? t(locale, 'hud.endless', { round: endlessN })
              : mode === 'daily'
                ? t(locale, 'daily.title')
                : mode === 'tutorial'
                  ? t(locale, 'hud.tutorial', { step: levelIndex + 1, total: TUTORIAL_LEVEL_COUNT })
                  : t(locale, 'hud.level', { level: levelIndex + 1 })}
          </span>
        </div>
        <div className="game-hearts flex items-center gap-0.5" aria-label={t(locale, 'hud.hearts', { hearts })}>
          {[0, 1, 2].map(i => (
            <span key={i} className={`game-heart${i < hearts ? '' : ' animate-heart-lose'}`}>
              <HeartIcon filled={i < hearts} className="w-6 h-6" />
            </span>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-1.5">
          <button onClick={onToggleSound} className="ui-icon-btn game-icon-btn" aria-label={t(locale, 'hud.sound')}>
            <Icon name={sound ? 'soundOn' : 'soundOff'} className="w-5 h-5" />
          </button>
          <button onClick={onRestart} className="ui-icon-btn game-icon-btn" aria-label={t(locale, 'hud.restart')}>
            <Icon name="restart" className="w-5 h-5" />
          </button>
          <button onClick={onFit} className="ui-icon-btn game-icon-btn game-hud-fit" aria-label={t(locale, 'hud.fit')}>
            <Icon name="fit" className="w-5 h-5" />
          </button>
        </div>
      </header>

      <div className="game-status w-full max-w-4xl mx-auto shrink-0 z-raised">
        <div className="game-status-row">
          <span className="game-status-arrows tabular-nums">{t(locale, 'hud.arrows', { cleared, total: totalArrows })}</span>
          <div className="game-progress">
            <div
              className="game-progress-fill"
              style={{ width: `${progress * 100}%`, background: `linear-gradient(90deg, var(--chapter-glow, var(--accent)), var(--success))` }}
            />
          </div>
          <span className="game-score-chip tabular-nums">
            <span className="game-score-star" aria-hidden="true">★</span>{' '}
            <span>{score}</span>
          </span>
          <span className="game-status-moves tabular-nums">{t(locale, 'hud.moves', { moves })}</span>
          {canUndo && (
            <button
              type="button"
              onClick={onUndo}
              aria-label={t(locale, 'hud.undo')}
              className="game-undo-btn"
            >
              <Icon name="undo" className="w-3.5 h-3.5" />{t(locale, 'hud.undoShort')}
            </button>
          )}
          {chapter && (
            <span className="game-status-meta game-status-chapter">
              {t(locale, `chapter.${chapter.id}`)}
            </span>
          )}
          <span className="game-status-meta game-status-level">{levelLabel}</span>
        </div>
        {eraserMode && (
          <div className="game-eraser-banner animate-pulse">
            {t(locale, 'hud.eraserActive')}
          </div>
        )}
      </div>
    </>
  );
}

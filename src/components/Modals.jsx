import React from 'react';
import { LEVELS } from '../game/levelConfigs.js';
import { TUTORIAL_LEVEL_COUNT } from '../game/tutorialLevels.js';
import { normaliseLocale, t } from '../game/i18n.js';
import { starsForRun } from '../game/progression.js';
import { getAchievement } from '../game/achievements.js';
import { Confetti } from './Confetti.jsx';
import { HeartIcon, Icon } from './Icons.jsx';
import { ModalDialog } from './ModalDialog.jsx';
import { Penguin, Sheep } from './Animals.jsx';

function Stars({ count, max = 3, locale = 'en' }) {
  return (
    <div className="modal-stars flex justify-center gap-2 my-2" aria-label={t(locale, 'common.stars', { stars: count, max })}>
      {[1, 2, 3].map(s => (
        <span
          key={s}
          data-earned={s <= count ? 'true' : 'false'}
          className={`modal-star ${s <= count ? 'is-earned animate-star-pop' : 'is-empty'}`}
          style={s <= count ? { animationDelay: `${(s - 1) * 0.14}s` } : undefined}
        >
          ★
        </span>
      ))}
    </div>
  );
}

export function GameModals({
  confetti, modal, revived, animal, hearts, score, moves, bestScore, winReward,
  mode, endlessN, levelIndex, onResume, onRestart, onMenu, onRevive, onNextLevel,
  save = {},
  locale: localeProp, onShare, shareState = 'idle', shareSummary = null,
  newlyUnlocked = [], powerupsUsed = 0,
}) {
  const locale = normaliseLocale(localeProp ?? save.locale);
  const topBest = Math.max(bestScore, score);

  return (
    <>
      {confetti && <Confetti />}
      {modal === 'pause' && (
        <ModalDialog labelledBy="pause-title" className="max-w-xs max-h-[90dvh] overflow-y-auto text-center">
          <div className="modal-pause-emblem" aria-hidden="true">
            <span className="modal-pause-bar" />
            <span className="modal-pause-bar" />
          </div>
          <h2 id="pause-title" className="modal-heading text-2xl font-black text-ink-strong">{t(locale, 'modal.paused')}</h2>
          <p className="text-ink-muted font-semibold text-sm mt-1 mb-5">{t(locale, 'modal.takeBreath')}</p>
          <div className="flex flex-col gap-2.5">
            <button onClick={onResume} className="ui-btn ui-btn-accent w-full !min-h-11 rounded-xl">{t(locale, 'modal.resume')}</button>
            <button onClick={onRestart} className="ui-btn ui-btn-secondary w-full !min-h-11 rounded-xl">{t(locale, 'modal.restartLevel')}</button>
            <button onClick={onMenu} className="ui-btn ui-btn-secondary w-full !min-h-11 rounded-xl">{t(locale, 'modal.menu')}</button>
          </div>
        </ModalDialog>
      )}
      {modal === 'hearts' && (
        <ModalDialog labelledBy="hearts-title" className="max-w-xs text-center">
          <div className="modal-arcade-ribbon is-defeat">
            {t(locale, 'modal.defeatBanner')}
          </div>
          <div className="flex justify-center gap-1.5 my-2">
            <HeartIcon filled={false} className="w-10 h-10" />
            <HeartIcon filled={false} className="w-10 h-10" />
            <HeartIcon filled={false} className="w-10 h-10" />
          </div>
          <h2 id="hearts-title" className="modal-heading text-2xl font-black text-ink-strong">{t(locale, 'modal.outOfHearts')}</h2>
          <p className="text-ink-muted font-semibold text-sm mt-1 mb-5">
            {t(locale, 'modal.tooManyWrong')}
            {mode === 'daily' && <span className="block mt-1.5 text-warning-ink font-bold">{t(locale, 'daily.firstAttemptOnly')}</span>}
          </p>
          <div className="flex flex-col gap-2.5">
            <button
              onClick={onRevive}
              disabled={revived}
              className={`ui-btn w-full !min-h-11 rounded-xl ${revived ? 'bg-surface-sunken text-ink-faint border-line-subtle' : 'ui-btn-danger'}`}
            >
              <HeartIcon filled className="w-5 h-5" /> {revived ? t(locale, 'modal.reviveUsed') : t(locale, 'modal.revive')}
            </button>
            <button onClick={onRestart} className="ui-btn ui-btn-accent w-full !min-h-11 rounded-xl">
              <Icon name="restart" className="w-5 h-5" /> {t(locale, 'modal.retryLevel')}
            </button>
            <button onClick={onMenu} className="ui-btn ui-btn-secondary w-full !min-h-11 rounded-xl">{t(locale, 'modal.menu')}</button>
          </div>
        </ModalDialog>
      )}
      {modal === 'complete' && (
        <ModalDialog labelledBy="complete-title" className="max-w-sm max-h-[90dvh] overflow-y-auto no-scrollbar text-center">
          <div className={`modal-arcade-ribbon ${animal ? 'is-rescue' : 'is-victory'}`}>
            {t(locale, animal ? 'modal.rescuedBanner' : 'modal.victoryBanner')}
          </div>

          <div className={`modal-badge-stage ${animal ? 'is-rescue' : 'is-victory'} animate-victory`}>
            {animal ? (
              <svg viewBox="-54 -54 108 108" className="w-16 h-16" aria-hidden="true">
                {animal === 'penguin' ? <Penguin cx={0} cy={-2} s={94} happy /> : <Sheep cx={0} cy={-2} s={94} happy />}
              </svg>
            ) : (
              <Icon name="trophy" className="w-10 h-10 text-warning" />
            )}
          </div>

          <h2 id="complete-title" className="modal-heading text-2xl font-black text-ink-strong">
            {animal ? t(locale, 'modal.animalRescued') : t(locale, 'modal.levelComplete')}
          </h2>

          <Stars locale={locale} count={starsForRun({ hearts, relaxed: save.relaxed === true, revived })} />

          <div className="modal-stat-grid">
            <div className="modal-stat-card">
              <span className="modal-stat-label">{t(locale, 'modal.score')}</span>
              <span className="modal-stat-value text-warning tabular-nums">{score}</span>
            </div>
            <div className="modal-stat-card">
              <span className="modal-stat-label">{t(locale, 'modal.movesLabel')}</span>
              <span className="modal-stat-value tabular-nums">{moves}</span>
            </div>
            <div className="modal-stat-card">
              <span className="modal-stat-label">{t(locale, 'modal.heartsLeft')}</span>
              <span className="modal-stat-value tabular-nums">{hearts} ❤️</span>
            </div>
          </div>

          <p className="text-ink-muted font-bold text-xs mt-2 tabular-nums">
            {save.relaxed ? t(locale, 'modal.practiceNotRecorded') : `${t(locale, 'modal.best')}: ${topBest}`}
          </p>

          {winReward && (
            <p className="modal-reward-pill">
              {t(locale, 'modal.milestoneReward')}
            </p>
          )}
          {save.relaxed && (
            <p className="text-info font-extrabold text-xs mt-1.5">
              {t(locale, 'modal.practiceResult')}
            </p>
          )}
          {animal && (
            <p className="text-ink-strong font-bold text-sm mt-1.5">
              {t(locale, 'modal.animalFree', { animal: t(locale, `animal.${animal}`) })}
            </p>
          )}

          {/* Replay motivation: what this run cost, and what to beat next time. */}
          <p className="text-ink-faint font-bold text-xs mt-1.5">
            {powerupsUsed === 0
              ? t(locale, 'modal.noPowerups')
              : t(locale, 'modal.powerupsUsed', { count: powerupsUsed })}
          </p>
          <p className="text-ink-faint font-semibold text-2xs mt-0.5">{t(locale, 'modal.replayGoal')}</p>

          {/* Achievements unlocked by this clear. */}
          {newlyUnlocked.length > 0 && (
            <ul className="mt-2.5 space-y-1 text-left">
              {newlyUnlocked.map(id => {
                const achievement = getAchievement(id);
                if (!achievement) return null;
                return (
                  <li key={id} className="flex items-center gap-2 rounded-lg border border-accent bg-accent-soft px-2.5 py-1.5">
                    <Icon name="trophy" className="w-4 h-4 text-accent shrink-0" />
                    <span className="text-xs font-extrabold text-ink-strong">{t(locale, achievement.nameKey)}</span>
                    <span className="text-2xs font-semibold text-ink-faint truncate">{t(locale, achievement.descKey)}</span>
                  </li>
                );
              })}
            </ul>
          )}

          <div className="flex flex-col gap-2.5 mt-4">
            {mode !== 'daily' && (
              <button onClick={onNextLevel} className="ui-btn ui-btn-accent w-full !min-h-11 rounded-xl">
                {mode === 'endless'
                  ? t(locale, 'modal.nextEndless', { round: endlessN + 1 })
                  : mode === 'tutorial'
                    ? levelIndex < TUTORIAL_LEVEL_COUNT - 1
                      ? t(locale, 'modal.nextLesson')
                      : t(locale, 'modal.finish')
                    : levelIndex < LEVELS.length - 1
                      ? t(locale, 'modal.nextLevel', { level: levelIndex + 2 })
                      : t(locale, 'modal.finish')}
                <Icon name="arrowRight" className="w-5 h-5" />
              </button>
            )}
            {onShare && (
              <button
                type="button"
                onClick={onShare}
                disabled={shareState === 'busy'}
                className="ui-btn ui-btn-secondary w-full !min-h-11 rounded-xl"
              >
                <Icon name="share" className="w-5 h-5" />
                {shareState === 'copied' ? t(locale, 'modal.shareCopied') : t(locale, 'modal.share')}
              </button>
            )}
            <button onClick={onMenu} className="ui-btn ui-btn-secondary w-full !min-h-11 rounded-xl">{t(locale, 'modal.menu')}</button>
          </div>
          {shareSummary && <p className="sr-only">{t(locale, 'share.noSolution')}</p>}
        </ModalDialog>
      )}
    </>
  );
}

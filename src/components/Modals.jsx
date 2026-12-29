import React from 'react';
import { LEVELS } from '../game/levelConfigs.js';
import { TUTORIAL_LEVEL_COUNT } from '../game/tutorialLevels.js';
import { normaliseLocale, t } from '../game/i18n.js';
import { starsForRun } from '../game/progression.js';
import { getAchievement } from '../game/achievements.js';
import { Confetti } from './Confetti.jsx';
import { HeartIcon, Icon } from './Icons.jsx';
import { ModalDialog } from './ModalDialog.jsx';

function Stars({ count, max = 3, locale = 'en' }) {
  return (
    <div className="flex justify-center gap-1 my-2" aria-label={t(locale, 'common.stars', { stars: count, max })}>
      {[1, 2, 3].map(s => (
        <span
          key={s}
          data-earned={s <= count ? 'true' : 'false'}
          className={`text-3xl ${s <= count ? 'text-warning animate-star-pop' : 'text-line-strong'}`}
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
  return (
    <>
      {confetti && <Confetti />}
      {modal === 'pause' && (
        <ModalDialog labelledBy="pause-title" className="max-w-xs max-h-[90dvh] overflow-y-auto text-center">
          <h2 id="pause-title" className="text-2xl font-black text-ink-strong">{t(locale, 'modal.paused')}</h2>
          <p className="text-ink-muted font-semibold mt-1 mb-5">{t(locale, 'modal.takeBreath')}</p>
          <div className="flex flex-col gap-2">
            <button onClick={onResume} className="ui-btn ui-btn-accent w-full !min-h-11 rounded-xl shadow-md">{t(locale, 'modal.resume')}</button>
            <button onClick={onRestart} className="ui-btn ui-btn-secondary w-full !min-h-11 rounded-xl">{t(locale, 'modal.restartLevel')}</button>
            <button onClick={onMenu} className="ui-btn ui-btn-secondary w-full !min-h-11 rounded-xl">{t(locale, 'modal.menu')}</button>
          </div>
        </ModalDialog>
      )}
      {modal === 'hearts' && (
        <ModalDialog labelledBy="hearts-title" className="max-w-xs text-center">
          <div className="flex justify-center gap-1 mb-2">
            <HeartIcon filled={false} className="w-10 h-10" />
            <HeartIcon filled={false} className="w-10 h-10" />
            <HeartIcon filled={false} className="w-10 h-10" />
          </div>
          <h2 id="hearts-title" className="text-2xl font-black text-ink-strong">{t(locale, 'modal.outOfHearts')}</h2>
          <p className="text-ink-muted font-semibold text-sm mt-1 mb-5">
            {t(locale, 'modal.tooManyWrong')}
            {mode === 'daily' && <span className="block mt-1">{t(locale, 'daily.firstAttemptOnly')}</span>}
          </p>
          <div className="flex flex-col gap-2">
            <button
              onClick={onRevive}
              disabled={revived}
              className={`ui-btn w-full !min-h-11 rounded-xl ${revived ? 'bg-surface-sunken text-ink-faint' : 'bg-danger text-ink-inverse shadow-md'}`}
            >
              <HeartIcon filled className="w-5 h-5" /> {revived ? t(locale, 'modal.reviveUsed') : t(locale, 'modal.revive')}
            </button>
            <button onClick={onRestart} className="ui-btn ui-btn-accent w-full !min-h-11 rounded-xl shadow-md">
              <Icon name="restart" className="w-5 h-5" /> {t(locale, 'modal.retryLevel')}
            </button>
            <button onClick={onMenu} className="ui-btn ui-btn-secondary w-full !min-h-11 rounded-xl">{t(locale, 'modal.menu')}</button>
          </div>
        </ModalDialog>
      )}
      {modal === 'complete' && (
        <ModalDialog labelledBy="complete-title" className="max-w-xs max-h-[90dvh] overflow-y-auto text-center">
          <div className="w-16 h-16 mx-auto rounded-full bg-warning-soft flex items-center justify-center mb-2 animate-victory">
            {animal ? <HeartIcon filled className="w-9 h-9" /> : <Icon name="trophy" className="w-9 h-9 text-warning" />}
          </div>
          <h2 id="complete-title" className="text-2xl font-black text-ink-strong">
            {animal ? t(locale, 'modal.animalRescued') : t(locale, 'modal.levelComplete')}
          </h2>
          <Stars locale={locale} count={starsForRun({ hearts, relaxed: save.relaxed === true, revived })} />
          <p className="text-ink-muted font-bold text-sm">
            {t(locale, 'modal.score')}: <span className="text-warning">{score}</span> · {t(locale, 'modal.movesLabel')}: {moves}
          </p>
          <p className="text-ink-muted font-semibold text-sm mt-1">
            {t(locale, 'modal.heartsLeft')}: {hearts} ❤️ · {save.relaxed ? t(locale, 'modal.practiceNotRecorded') : `${t(locale, 'modal.best')}: ${Math.max(bestScore, score)}`}
          </p>
          {winReward && <p className="text-success font-extrabold text-sm mt-1">{t(locale, 'modal.milestoneReward')}</p>}
          {save.relaxed && (
            <p className="text-info font-extrabold text-sm mt-1">
              {t(locale, 'modal.practiceResult')}
            </p>
          )}
          {animal && <p className="text-ink-muted font-semibold text-sm mt-1">{t(locale, 'modal.animalFree', { animal: t(locale, `animal.${animal}`) })}</p>}

          {/* Replay motivation: what this run cost, and what to beat next time. */}
          <p className="text-ink-faint font-bold text-xs mt-1">
            {powerupsUsed === 0
              ? t(locale, 'modal.noPowerups')
              : t(locale, 'modal.powerupsUsed', { count: powerupsUsed })}
          </p>
          <p className="text-ink-faint font-semibold text-2xs mt-0.5">{t(locale, 'modal.replayGoal')}</p>

          {/* Achievements unlocked by this clear. */}
          {newlyUnlocked.length > 0 && (
            <ul className="mt-2 space-y-1 text-left">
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

          <div className="flex flex-col gap-2 mt-5">
            {mode !== 'daily' && (
              <button onClick={onNextLevel} className="ui-btn ui-btn-accent w-full !min-h-11 rounded-xl shadow-md">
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

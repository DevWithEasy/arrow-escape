import { useCallback, useEffect, useRef, useState } from 'react';
import { generateLevel, endlessConfig, buildOccupancyGrid, buildOccupied, checkRay, findFreeArrows, rayCells, DIRS } from '../game/generator.js';
import { LEVELS } from '../game/levelConfigs.js';
import { TUTORIAL_LEVELS, TUTORIAL_LEVEL_COUNT } from '../game/tutorialLevels.js';
import { requestLevelInWorker, shouldUseGeneratorWorker } from '../game/levelGeneratorClient.js';
import { audio } from '../game/audio.js';
import { claimGift, formatGiftCooldown, getComboMultiplier, getLevelClearReward } from '../game/economy.js';
import { CELL, ESCAPE_MS } from '../game/constants.js';
import { createDefaultSave, loadSave, persistSave, unitVolume } from '../game/save.js';
import { getChapter } from '../game/chapters.js';
import { dailyConfig, dailyDate, dailyStatus, previousDayOf, recordDailyResult } from '../game/daily.js';
import { achievementsAfterClear, evaluateAchievements } from '../game/achievements.js';
import { buildShareSummary, shareResult } from '../game/shareCard.js';
import { normaliseLocale, t } from '../game/i18n.js';
import { bucketDuration, bucketMoves, clearQueue, configureAnalytics, flush, hydrateQueue, track } from '../game/analytics.js';
import { clearCrashQueue, configureCrashReporting, flushCrashes, hydrateCrashQueue, reportCrash } from '../game/crash.js';
import { hasConsent, setConsent } from '../game/consent.js';
import { configureCloud, deleteCloudData as removeCloudData, downloadSave, exportSave as serialiseSave, mergeSaves, transferGuestSave, uploadSave } from '../game/cloud.js';
import { deleteRemoteSave, isFirebaseConfigured, loadRemoteSave, signInWithGoogle as firebaseSignInWithGoogle, signOutGoogle as firebaseSignOutGoogle, subscribeAuthState, writeRemoteSave } from '../game/firebase.js';
import { recordLevelResult, starsForRun } from '../game/progression.js';
import { haptic } from '../game/haptics.js';
import { useRunTimers } from './useRunTimers.js';
import { useBoardView } from './useBoardView.js';
import { useKeyboardShortcuts } from './useKeyboardShortcuts.js';

// Owns game state, level lifecycle, persistence and gameplay actions. The
// component tree only renders the values/actions returned here.
export function useGame() {

  const [save, setSave] = useState(loadSave);
  const [screen, setScreen] = useState('menu'); // menu | game
  const [mode, setMode] = useState('levels'); // levels | endless | daily | tutorial
  const [levelIndex, setLevelIndex] = useState(0);
  const [endlessN, setEndlessN] = useState(1);
  const [levelCfg, setLevelCfg] = useState(LEVELS[0]);
  const [levelData, setLevelData] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [showGenerationSpinner, setShowGenerationSpinner] = useState(false);
  const [arrows, setArrows] = useState([]);
  const [totalArrows, setTotalArrows] = useState(0);
  const [hearts, setHearts] = useState(3);
  const [score, setScore] = useState(0);
  const [moves, setMoves] = useState(0);
  const [combo, setCombo] = useState(0);
  const [exiting, setExiting] = useState([]);
  const [flashId, setFlashId] = useState(null);
  const [shakeId, setShakeId] = useState(null);
  const [collision, setCollision] = useState(null);
  const [hintId, setHintId] = useState(null);
  const [eraserMode, setEraserMode] = useState(false);
  const [showGuides, setShowGuides] = useState(false);
  const [modal, setModal] = useState(null); // hearts | complete | pause
  const [confetti, setConfetti] = useState(false);
  const [revived, setRevived] = useState(false);
  const [winReward, setWinReward] = useState(false);
  const [toast, setToast] = useState(null);
  // Screen-reader announcements, split by urgency. A zero-width space is
  // alternated in so repeating the same message still re-triggers the live
  // region (screen readers ignore identical text updates).
  const [announcement, setAnnouncement] = useState({ polite: '', assertive: '', id: 0 });
  // Achievement ids unlocked by the most recent clear, so the result screen and
  // the toast can name them.
  const [newlyUnlocked, setNewlyUnlocked] = useState([]);
  // Power-ups spent on the board that just finished; shown on the result screen
  // as the "clean run" signal and the replay goal.
  const [powerupsUsed, setPowerupsUsed] = useState(0);
  const [floating, setFloating] = useState([]);
  const [canUndo, setCanUndo] = useState(false);
  const [runId, setRunId] = useState(0);
  const [clock, setClock] = useState(() => Date.now());
  const [authUser, setAuthUser] = useState(null);
  const [authBusy, setAuthBusy] = useState(false);
  const firebaseReady = isFirebaseConfigured();
  const hasSyncedOnceRef = useRef(false);

  const arrowsRef = useRef(arrows); arrowsRef.current = arrows;
  const heartsRef = useRef(hearts); heartsRef.current = hearts;
  const saveRef = useRef(save); saveRef.current = save;
  const localeRef = useRef('en');
  const locale = normaliseLocale(save.locale); localeRef.current = locale;
  // Reads the ref, so memoised callbacks and timers always use the live language.
  const tr = (key, vars) => t(localeRef.current, key, vars);
  const scoreRef = useRef(0);
  const movesRef = useRef(0);
  const comboRef = useRef(0);
  const inputLockedRef = useRef(false);
  const winScheduledRef = useRef(false);
  const generationRequestRef = useRef(null);
  const generationTokenRef = useRef(0);
  const generationTimerRef = useRef(null);
  const lastMoveSnapshotRef = useRef(null);
  // Highest combo multiplier already announced, so the live region is not
  // spammed on every consecutive arrow.
  const maxMultiplierRef = useRef(1);
  // Power-ups spent on the current board; drives the "clean run" achievement
  // and the replay goal shown on the result screen.
  const powerupsUsedRef = useRef(0);
  // When the current run started, for the coarse duration bucket.
  const runStartedAtRef = useRef(0);
  const sessionStartedAtRef = useRef(Date.now());

  /**
   * Record one analytics event against the current save.
   *
   * The consent gate lives inside `track`, so this wrapper cannot opt anyone
   * in. Events carry no free text: only numbers, small enums and coarse
   * buckets, which is what makes the payload safe to send at all.
   */
  const emit = useCallback((name, props) => {
    track(saveRef.current, name, props);
  }, []);
  const undoUsedRef = useRef(false);
  // Daily progress as it was before a defeat was recorded, so a Revive can
  // continue the same attempt.
  const dailyBeforeFailRef = useRef(null);
  const winTimerRef = useRef(null);
  const heartsTimerRef = useRef(null);
  const onArrowClickRef = useRef(null);
  const lifecycleRef = useRef({ screen, modal, isGenerating });
  lifecycleRef.current = { screen, modal, isGenerating };
  const selectArrow = useCallback((arrow) => onArrowClickRef.current?.(arrow), []);

  function feedback(pattern) {
    if (saveRef.current.haptics !== false) haptic(pattern);
  }
  const { clearTimers, cancelTimer, schedule, invalidateRun, toastTimer, hintTimer } = useRunTimers();

  const size = levelData?.size || 6;
  const boardPx = size * CELL;
  const cage = levelData?.cage || null;

  // Persistence
  useEffect(() => { persistSave(save); }, [save]);

  // Telemetry transports are injected, never hard-coded, so the shipped build
  // has no endpoint and no network call. Both are consent-gated inside the
  // modules themselves; wiring them here does not opt anyone in.
  useEffect(() => {
    const store = typeof localStorage !== 'undefined' ? localStorage : null;
    configureAnalytics({ send: null, store });
    configureCrashReporting({ send: null, store });
    hydrateQueue(store);
    hydrateCrashQueue(store);
    track(saveRef.current, 'session_start', { locale: normaliseLocale(saveRef.current.locale) });
    return () => {
      track(saveRef.current, 'session_end', {
        durationBucket: bucketDuration(Date.now() - (sessionStartedAtRef.current || Date.now())),
      });
      flush(saveRef.current);
      flushCrashes(saveRef.current);
    };
  }, []);
  // Expose the active language to CSS and assistive tech. `:lang(bn)` picks the
  // Bengali font stack and the extra line-height conjuncts need, and screen
  // readers switch voice from the document language.
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const tag = locale === 'bn' ? 'bn' : 'en';
    document.documentElement.lang = tag;
  }, [locale]);
  useEffect(() => { audio.setEnabled(save.sound); }, [save.sound]);
  useEffect(() => {
    audio.setVolumes({ music: save.musicVolume, sfx: save.sfxVolume });
  }, [save.musicVolume, save.sfxVolume]);

  // iOS Safari only starts audio from a real gesture, so unlock on the first
  // pointer/key interaction instead of on mount.
  useEffect(() => {
    const unlock = () => { audio.unlock(); };
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  // Generative chapter music: runs only during active, uninterrupted play.
  useEffect(() => {
    const active = screen === 'game' && !modal && !isGenerating && save.sound;
    if (!active) { audio.stopMusic(); return; }
    audio.setMusicProfile(mode === 'endless' ? 'summit' : mode === 'tutorial' ? 'tutorial' : getChapter(levelIndex).id);
    audio.startMusic();
  }, [screen, modal, isGenerating, save.sound, mode, levelIndex]);
  useEffect(() => {
    const onVisibilityChange = () => {
      if (typeof document === 'undefined') return;
      if (document.visibilityState === 'hidden') {
        audio.suspend();
        const current = lifecycleRef.current;
        if (current.screen === 'game' && !current.modal && !current.isGenerating && !inputLockedRef.current) {
          setModal('pause');
        }
      } else {
        audio.resume();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, []);
  useEffect(() => {
    if (screen !== 'menu') return;
    setClock(Date.now());
    const id = setInterval(() => setClock(Date.now()), 60000);
    return () => clearInterval(id);
  }, [screen]);

  const {
    boardRef, boardTransformRef, viewRef, containerSize, fitViewFor, updateView,
    fitScreen, zoomCenter, zoomPercent, isZoomedIn,
    onPointerDown, onPointerMove, onPointerUp,
    resetGestures, resetFit, suppressClickRef,
  } = useBoardView({ screen, isGenerating, runId, boardPx, modal, inputLockedRef });

  const announce = useCallback((text, options = {}) => {
    if (!text) return;
    const assertive = options.assertive === true;
    setAnnouncement(prev => {
      const tick = prev.id % 2 === 0 ? '\u200B' : '';
      const message = `${text}${tick}`;
      return {
        polite: assertive ? prev.polite : message,
        assertive: assertive ? message : prev.assertive,
        id: prev.id + 1,
      };
    });
  }, []);

  const showToast = useCallback((text) => {
    setToast({ text, id: Date.now() });
    if (toastTimer.current) cancelTimer(toastTimer.current);
    toastTimer.current = schedule(() => {
      setToast(null);
      toastTimer.current = null;
    }, 1700);
  }, [cancelTimer, schedule]);

  function claimFreeGift() {
    const result = claimGift(saveRef.current, Date.now());
    if (!result.claimed) {
      showToast(tr('toast.giftWait', { time: formatGiftCooldown(result.status.remaining, localeRef.current) }));
      return;
    }
    saveRef.current = result.save;
    setSave(result.save);
    audio.pop();
    feedback(20);
    showToast(tr('toast.giftClaimed'));
  }

  function toggleSetting(key) {
    const next = { ...saveRef.current, [key]: !saveRef.current[key] };
    saveRef.current = next;
    setSave(next);
  }

  // Independent SFX / Music sliders. Values are clamped here as well as in the
  // save normaliser so an out-of-range slider can never mute the game.
  function setVolume(key, value) {
    if (key !== 'musicVolume' && key !== 'sfxVolume') return;
    const next = { ...saveRef.current, [key]: unitVolume(value, saveRef.current[key]) };
    saveRef.current = next;
    setSave(next);
    audio.setVolumes({ music: next.musicVolume, sfx: next.sfxVolume });
    if (key === 'sfxVolume' && next.sfxVolume > 0) audio.click();
  }

  function resetProgress() {
    if (!window.confirm(tr('settings.resetConfirm'))) return false;
    const current = saveRef.current;
    const fresh = {
      ...createDefaultSave(current.sound),
      haptics: current.haptics,
      highContrast: current.highContrast,
      relaxed: current.relaxed,
      locale: current.locale,
    };
    saveRef.current = fresh;
    setSave(fresh);
    goToMenu();
    showToast(tr('toast.progressReset'));
    return true;
  }

  // ---------- Level lifecycle ----------
  const cancelGeneration = useCallback(() => {
    generationTokenRef.current += 1;
    const request = generationRequestRef.current;
    generationRequestRef.current = null;
    request?.cancel();
    if (generationTimerRef.current != null) {
      cancelTimer(generationTimerRef.current);
      generationTimerRef.current = null;
    }
  }, [cancelTimer]);

  useEffect(() => () => cancelGeneration(), [cancelGeneration]);

  const startWithCfg = useCallback((cfg, idx, m, eN, restart = false) => {
    cancelGeneration();
    invalidateRun();
    clearTimers();
    if (cfg.tutorial && cfg.powerup && (saveRef.current.powerups[cfg.powerup] || 0) <= 0) {
      const next = {
        ...saveRef.current,
        powerups: { ...saveRef.current.powerups, [cfg.powerup]: 1 },
      };
      saveRef.current = next;
      setSave(next);
    }
    const token = generationTokenRef.current;

    const clearGenerationTimer = () => {
      if (generationTimerRef.current != null) {
        cancelTimer(generationTimerRef.current);
        generationTimerRef.current = null;
      }
    };

    const resetRun = () => {
      setArrows([]); arrowsRef.current = []; setTotalArrows(0);
      setHearts(3); heartsRef.current = 3;
      scoreRef.current = 0; movesRef.current = 0; comboRef.current = 0;
      setScore(0); setMoves(0); setCombo(0); setExiting([]); setModal(null); setConfetti(false); setRevived(false); setWinReward(false);
      maxMultiplierRef.current = 1;
      powerupsUsedRef.current = 0;
      setAnnouncement(prev => ({ polite: '', assertive: '', id: prev.id + 1 }));
      setEraserMode(false); setHintId(null); setCollision(null); setFlashId(null); setShakeId(null); setFloating([]); setToast(null);
      winScheduledRef.current = false;
      lastMoveSnapshotRef.current = null;
      undoUsedRef.current = false;
      dailyBeforeFailRef.current = null;
      winTimerRef.current = null;
      heartsTimerRef.current = null;
      setCanUndo(false);
    };

    const failGeneration = error => {
      clearGenerationTimer();
      generationRequestRef.current = null;
      inputLockedRef.current = true;
      setIsGenerating(false); setShowGenerationSpinner(false);
      setModal(null); setScreen('menu');
      if (error) console.error('Level generation failed', error);
      showToast(tr('toast.generationFailed'));
      return false;
    };

    const commitLevel = lvl => {
      clearGenerationTimer();
      generationRequestRef.current = null;
      setLevelCfg(cfg); setLevelData(lvl); setLevelIndex(idx); setMode(m); setEndlessN(eN || 1);
      resetRun();
      setArrows(lvl.arrows); arrowsRef.current = lvl.arrows; setTotalArrows(lvl.arrows.length);
      inputLockedRef.current = false;
      resetGestures(); resetFit();
      if (m === 'levels') setSave(prev => ({ ...prev, lastPlayed: idx }));
      runStartedAtRef.current = Date.now();
      if (m === 'daily') emit('daily_start');
      else if (idx === 0 && cfg.tutorial === true) emit('tutorial_start');
      emit('level_start', { level: m === 'endless' ? eN : idx, mode: m });
      setRunId(r => r + 1);
      setIsGenerating(false); setShowGenerationSpinner(false);
      setScreen('game');
      const hidden = typeof document !== 'undefined' && document.visibilityState === 'hidden';
      if (hidden) setModal('pause');
      else audio.click();
      if (restart) showToast(tr('toast.levelRestarted'));
      return true;
    };

    if (!shouldUseGeneratorWorker(cfg)) {
      let lvl;
      try { lvl = generateLevel(cfg); } catch (error) { return failGeneration(error); }
      if (!lvl?.solvable || !lvl.arrows?.length) return failGeneration();
      return commitLevel(lvl);
    }

    // Large boards are prepared off the main thread. Reset the visible run
    // immediately so an old board cannot be interacted with while loading.
    setLevelCfg(cfg); setLevelIndex(idx); setMode(m); setEndlessN(eN || 1); setLevelData(null);
    resetRun();
    inputLockedRef.current = true;
    resetGestures(); resetFit();
    setIsGenerating(true); setShowGenerationSpinner(false);
    setScreen('game');

    const request = requestLevelInWorker(cfg);
    generationRequestRef.current = request;
    generationTimerRef.current = schedule(() => {
      generationTimerRef.current = null;
      if (token === generationTokenRef.current) setShowGenerationSpinner(true);
    }, 80);

    request.promise.then(lvl => {
      if (token !== generationTokenRef.current) return;
      if (!lvl) return;
      if (!lvl.solvable || !lvl.arrows?.length) {
        failGeneration(new Error('The worker returned an invalid level.'));
        return;
      }
      commitLevel(lvl);
    }).catch(error => {
      if (token !== generationTokenRef.current) return;
      failGeneration(error);
    });
    return true;
  }, [cancelGeneration, cancelTimer, clearTimers, showToast, invalidateRun, resetGestures, resetFit, schedule]);

  function startLevel(idx) { startWithCfg(LEVELS[idx], idx, 'levels', 1); }
  function startTutorialStep(step) {
    if (step < 0 || step >= TUTORIAL_LEVEL_COUNT) return;
    startWithCfg(TUTORIAL_LEVELS[step], step, 'tutorial', 1);
  }
  function startTutorial() {
    const next = {
      ...saveRef.current,
      coachSeen: false,
      tutorial: { completed: false, dismissedStep: null },
    };
    saveRef.current = next;
    setSave(next);
    startTutorialStep(0);
  }
  function startEndless(n) { startWithCfg(endlessConfig(n), 0, 'endless', n); }

  /**
   * Load today's challenge board. The seed comes from the local calendar date,
   * so the same device reproduces the same board after a reload or while
   * offline.
   */
  function startDaily(date = dailyDate()) {
    const today = dailyDate(date);
    if (!today) return;
    startWithCfg(dailyConfig(today), 0, 'daily', 1);
  }
  function restartLevel() { startWithCfg(levelCfg, levelIndex, mode, endlessN, true); }
  function goToMenu() {
    cancelGeneration();
    invalidateRun();
    clearTimers();
    winTimerRef.current = null;
    heartsTimerRef.current = null;
    lastMoveSnapshotRef.current = null;
    undoUsedRef.current = false;
    setCanUndo(false);
    setIsGenerating(false); setShowGenerationSpinner(false);
    inputLockedRef.current = true;
    resetGestures();
    comboRef.current = 0; setCombo(0);
    setModal(null); setConfetti(false); setEraserMode(false); setToast(null);
    setScreen('menu');
  }

  function handleWin() {
    if (arrowsRef.current.length !== 0 || winScheduledRef.current) return;
    winTimerRef.current = null;
    winScheduledRef.current = true;
    inputLockedRef.current = true;
    setEraserMode(false);
    audio.win(); feedback([20, 40, 20]); setConfetti(true);
    if (levelCfg.animal) { audio.cage(); feedback([15, 30, 15, 30]); }
    const finalScore = scoreRef.current;
    const relaxed = saveRef.current.relaxed === true;
    const clearReward = getLevelClearReward(levelIndex, mode);
    const earnedMilestone = !relaxed && Boolean(clearReward.hint);
    setWinReward(earnedMilestone);
    const stars = starsForRun({ hearts: heartsRef.current, relaxed, revived });
    const isTutorialFinish = mode === 'tutorial' && levelIndex === TUTORIAL_LEVEL_COUNT - 1;
    const today = levelCfg.date || dailyDate();

    // Compute the retention outcome from the pre-win save so the toast can name
    // exactly what this clear unlocked.
    const before = saveRef.current;
    const outcome = achievementsAfterClear(before, {
      perfect: heartsRef.current >= 3,
      noPowerup: powerupsUsedRef.current === 0,
      tutorialDone: isTutorialFinish,
      maxCombo: maxMultiplierRef.current,
      maxLevelCleared: mode === 'levels' ? levelIndex : 0,
      endlessBest: mode === 'endless' ? endlessN : 0,
      dailyStreak: mode === 'daily'
        ? (before.daily?.lastDate === previousDayOf(today) ? (before.daily?.streak || 0) + 1 : 1)
        : Number(before.daily?.streak) || 0,
    });
    setNewlyUnlocked(outcome.newlyUnlocked);
    setPowerupsUsed(powerupsUsedRef.current);

    // Coarse completion telemetry: enough to see a difficulty cliff, not
    // enough to reconstruct a session. All props are numbers or buckets.
    const durationBucket = bucketDuration(Date.now() - runStartedAtRef.current);
    const movesBucket = bucketMoves(movesRef.current);
    if (mode === 'daily') {
      emit('daily_clear', { stars, movesBucket, durationBucket });
    }
    emit('level_clear', {
      level: mode === 'endless' ? endlessN : levelIndex,
      mode,
      stars,
      movesBucket,
      hearts: heartsRef.current,
      powerupsUsed: powerupsUsedRef.current,
      durationBucket,
    });
    if (isTutorialFinish) emit('tutorial_complete', { durationBucket });
    for (const id of outcome.newlyUnlocked) emit('achievement_unlocked', { achievement: id });

    setSave(prev => {
      // Daily runs are recorded only in `daily`, and the optional tutorial is
      // not part of campaign progress; neither touches stars, unlocks or best
      // scores (levelIndex is the step index during the tutorial).
      let next = (mode === 'daily' || mode === 'tutorial') ? prev : recordLevelResult(prev, {
        mode,
        levelIndex,
        endlessN,
        hearts: heartsRef.current,
        score: finalScore,
        rewardHint: clearReward.hint || 0,
        relaxed,
        revived,
        levelCount: LEVELS.length,
      });
      if (isTutorialFinish) {
        next = {
          ...next,
          coachSeen: true,
          tutorial: { ...next.tutorial, completed: true, dismissedStep: null },
        };
      }
      if (mode === 'daily') {
        next = recordDailyResult(next, today, {
          cleared: true, score: finalScore, stars, moves: movesRef.current,
        });
      }
      const updated = achievementsAfterClear(next, {
        perfect: heartsRef.current >= 3,
        noPowerup: powerupsUsedRef.current === 0,
        tutorialDone: isTutorialFinish,
        maxCombo: maxMultiplierRef.current,
        maxLevelCleared: mode === 'levels' ? levelIndex : 0,
        endlessBest: mode === 'endless' ? endlessN : 0,
        dailyStreak: Number(next.daily?.streak) || 0,
      });
      return { ...next, achievements: { unlocked: updated.unlocked, counters: updated.counters } };
    });
    setModal('complete');
    announce(
      `${levelCfg.animal ? `${tr('announce.animalRescued')} ` : ''}${tr(stars === 1 ? 'announce.levelCompleteOne' : 'announce.levelComplete', { stars, score: finalScore })}`,
      { assertive: true },
    );
  }

  function removeArrowById(id, animMode = 'slide') {
    const arrow = arrowsRef.current.find(a => a.id === id);
    if (!arrow) return;
    const remaining = arrowsRef.current.filter(a => a.id !== id);
    arrowsRef.current = remaining; setArrows(remaining);
    comboRef.current += 1;
    const comboValue = comboRef.current;
    const multiplier = getComboMultiplier(comboValue);
    const gained = (100 + arrow.cells.length * 10) * multiplier;
    setCombo(comboValue);
    if (multiplier > maxMultiplierRef.current) {
      maxMultiplierRef.current = multiplier;
      announce(tr('announce.combo', { multiplier }));
    }
    let dx = 0, dy = 0;
    if (animMode === 'slide') {
      const head = arrow.cells[arrow.cells.length - 1];
      const steps = rayCells(head, arrow.dir, size).length;
      const dist = (steps + 2) * CELL;
      dx = DIRS[arrow.dir].dc * dist; dy = DIRS[arrow.dir].dr * dist;
      audio.whoosh(comboValue);
    } else { audio.erase(comboValue); }
    feedback(animMode === 'erase' ? 10 : 18);
    const exitKey = `${id}-${Date.now()}-${Math.random()}`;
    setExiting(prev => [...prev, { arrow, dx, dy, mode: animMode, key: exitKey }]);
    schedule(() => setExiting(prev => prev.filter(e => e.key !== exitKey)), animMode === 'erase' ? 620 : ESCAPE_MS + 120);
    scoreRef.current += gained;
    movesRef.current += 1;
    setScore(scoreRef.current);
    setMoves(movesRef.current);
    const head = arrow.cells[arrow.cells.length - 1];
    const fid = Date.now() + Math.random();
    setFloating(prev => [...prev, { id: fid, x: (head[1] + 0.5) * CELL, y: (head[0] + 0.5) * CELL, text: `+${gained}${multiplier > 1 ? ` ×${multiplier}` : ''}` }]);
    schedule(() => setFloating(prev => prev.filter(f => f.id !== fid)), 900);
    if (remaining.length === 0) {
      winTimerRef.current = schedule(handleWin, animMode === 'erase' ? 620 : ESCAPE_MS + 150);
    }
  }

  function dismissCoach() {
    if (mode !== 'tutorial' || !levelCfg.tutorial || saveRef.current.tutorial?.completed) return;
    if (saveRef.current.tutorial?.dismissedStep === levelIndex) return;
    const next = {
      ...saveRef.current,
      coachSeen: true,
      tutorial: { ...saveRef.current.tutorial, dismissedStep: levelIndex },
    };
    saveRef.current = next;
    setSave(next);
  }

  function captureMoveSnapshot() {
    if (undoUsedRef.current) return;
    lastMoveSnapshotRef.current = {
      arrows: [...arrowsRef.current],
      hearts: heartsRef.current,
      score: scoreRef.current,
      moves: movesRef.current,
      combo: comboRef.current,
      eraser: saveRef.current.powerups.eraser || 0,
    };
    setCanUndo(true);
  }

  function undoMove() {
    const snapshot = lastMoveSnapshotRef.current;
    if (!snapshot || modal) return;
    if (winTimerRef.current != null) {
      cancelTimer(winTimerRef.current);
      winTimerRef.current = null;
    }
    if (heartsTimerRef.current != null) {
      cancelTimer(heartsTimerRef.current);
      heartsTimerRef.current = null;
    }
    arrowsRef.current = snapshot.arrows; setArrows(snapshot.arrows);
    heartsRef.current = snapshot.hearts; setHearts(snapshot.hearts);
    scoreRef.current = snapshot.score; setScore(snapshot.score);
    movesRef.current = snapshot.moves; setMoves(snapshot.moves);
    comboRef.current = snapshot.combo; setCombo(snapshot.combo);
    const nextSave = {
      ...saveRef.current,
      powerups: { ...saveRef.current.powerups, eraser: snapshot.eraser },
    };
    saveRef.current = nextSave; setSave(nextSave);
    setExiting([]); setFloating([]); setFlashId(null); setShakeId(null); setCollision(null); setHintId(null);
    inputLockedRef.current = false;
    lastMoveSnapshotRef.current = null;
    undoUsedRef.current = true;
    setCanUndo(false);
    audio.click(); feedback(12);
    showToast(tr('toast.lastMoveUndone'));
  }

  /**
   * Losing the last heart ends the day's attempt. It is saved as the dialog
   * opens, not when a button is pressed, so reloading cannot dodge it.
   */
  function recordDailyDefeat() {
    const current = saveRef.current;
    dailyBeforeFailRef.current = current.daily;
    const next = recordDailyResult(current, levelCfg.date || dailyDate(), {
      cleared: false, score: scoreRef.current, stars: 0, moves: movesRef.current,
    });
    saveRef.current = next;
    setSave(next);
  }

  function onArrowClick(arrow) {
    // Consume the suppression rather than testing it: the flag belongs to one
    // gesture's synthetic click, and leaving it set would swallow the next tap.
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }
    if (modal || inputLockedRef.current) return;
    if (!arrowsRef.current.some(a => a.id === arrow.id)) return;
    dismissCoach();
    if (eraserMode) {
      if ((saveRef.current.powerups.eraser || 0) <= 0) {
        setEraserMode(false);
        showToast(tr('toast.outOfErasers'));
        return;
      }
      captureMoveSnapshot();
      // Deduct only when an arrow is actually erased, never on toggle/restart.
      setSave(prev => ({ ...prev, powerups: { ...prev.powerups, eraser: Math.max(0, prev.powerups.eraser - 1) } }));
      setEraserMode(false);
      powerupsUsedRef.current += 1;
      emit('powerup_use', { powerup: 'eraser', level: levelIndex });
      removeArrowById(arrow.id, 'erase');
      showToast(tr('toast.erased'));
      return;
    }
    captureMoveSnapshot();
    const occ = buildOccupancyGrid(arrowsRef.current, size) || buildOccupied(arrowsRef.current, size);
    const { free, blocker } = checkRay(arrow, occ, size, { cage });
    if (free) { removeArrowById(arrow.id, 'slide'); return; }
    // Blocked
    audio.error();
    comboRef.current = 0; setCombo(0);
    feedback([30, 40, 30]);
    setFlashId(arrow.id); setShakeId(arrow.id);
    if (blocker) setCollision({ r: blocker.r, c: blocker.c, key: Date.now() });
    schedule(() => { setFlashId(null); setShakeId(null); }, 500);
    schedule(() => setCollision(null), 720);
    const relaxed = saveRef.current.relaxed === true;
    const nh = relaxed ? heartsRef.current : heartsRef.current - 1;
    if (!relaxed) {
      heartsRef.current = nh; setHearts(nh);
    }
    showToast(tr(relaxed ? 'toast.relaxed' : blocker?.cage ? 'toast.blockedByCage' : 'toast.wrongClick'));
    announce(
      relaxed
        ? tr('announce.blockedRelaxed')
        : tr(nh === 1 ? 'announce.wrongTapOne' : 'announce.wrongTap', { hearts: nh }),
      { assertive: true },
    );
    if (!relaxed && nh <= 0) {
      // Lock immediately; the modal delay must not allow extra clicks.
      emit('level_fail', {
        level: mode === 'endless' ? endlessN : levelIndex,
        mode,
        hearts: 0,
        durationBucket: bucketDuration(Date.now() - runStartedAtRef.current),
      });
      inputLockedRef.current = true;
      setEraserMode(false);
      heartsTimerRef.current = schedule(() => {
        heartsTimerRef.current = null;
        if (mode === 'daily') recordDailyDefeat();
        setModal('hearts'); audio.lose();
      }, 720);
    }
  }
  onArrowClickRef.current = onArrowClick;
  useKeyboardShortcuts({
    screen,
    inputLockedRef,
    actions: {
      modal, eraserMode, isGenerating, useHint, toggleEraser, useWand, toggleGuides, restartLevel, undoMove,
      zoomCenter, fitScreen, goToMenu,
      resume: () => { setModal(null); audio.click(); },
      cancelEraser: () => { setEraserMode(false); audio.click(); showToast(tr('toast.eraserCancelled')); },
    },
  });

  // ---------- Power-ups ----------
  function useHint() {
    if (modal || inputLockedRef.current) return;
    dismissCoach();
    if (saveRef.current.powerups.hint <= 0) { showToast(tr('toast.outOfHints')); return; }
    const free = findFreeArrows(arrowsRef.current, size, { cage });
    if (!free.length) { showToast(tr('toast.noFreeArrow')); return; }
    const pick = free[0];
    setSave(prev => ({ ...prev, powerups: { ...prev.powerups, hint: Math.max(0, prev.powerups.hint - 1) } }));
    powerupsUsedRef.current += 1;
    emit('powerup_use', { powerup: 'hint', level: levelIndex });
    setHintId(pick.id); audio.hint();
    announce(tr('announce.hint', { hints: Math.max(0, saveRef.current.powerups.hint - 1) }));
    // Pan to the hinted arrow
    const head = pick.cells[pick.cells.length - 1];
    const cx = (head[1] + 0.5) * CELL, cy = (head[0] + 0.5) * CELL;
    const { w, h } = containerSize;
    if (w && h) {
      const fit = fitViewFor(w, h, boardPx);
      const s = Math.max(viewRef.current.scale, (fit ? fit.scale : 1) * 1.5);
      updateView({ scale: s, tx: w / 2 - cx * s, ty: h / 2 - cy * s });
    }
    if (hintTimer.current) cancelTimer(hintTimer.current);
    hintTimer.current = schedule(() => { setHintId(null); hintTimer.current = null; }, 3400);
  }
  function toggleEraser() {
    if (modal || inputLockedRef.current) return;
    dismissCoach();
    if (eraserMode) { setEraserMode(false); showToast(tr('toast.eraserCancelled')); announce(tr('announce.eraserCancelled')); return; }
    if (saveRef.current.powerups.eraser <= 0) { showToast(tr('toast.outOfErasers')); return; }
    // The charge is deducted in onArrowClick only after a real erase.
    setEraserMode(true); audio.click(); showToast(tr('toast.eraserReady'));
    announce(tr('announce.eraserReady'));
  }
  function useWand() {
    if (modal || inputLockedRef.current) return;
    dismissCoach();
    if (saveRef.current.powerups.wand <= 0) { showToast(tr('toast.outOfWands')); return; }
    const picks = []; let rem = [...arrowsRef.current];
    for (let i = 0; i < 3; i++) {
      const free = findFreeArrows(rem, size, { cage });
      if (!free.length) break;
      picks.push(free[0]); rem = rem.filter(a => a.id !== free[0].id);
    }
    if (!picks.length) { showToast(tr('toast.noWandTarget')); return; }
    // Wand removes several arrows on a timer, so its multi-step batch is not
    // compatible with the one-step direct-tap recovery snapshot.
    lastMoveSnapshotRef.current = null;
    undoUsedRef.current = true;
    setCanUndo(false);
    setSave(prev => ({ ...prev, powerups: { ...prev.powerups, wand: Math.max(0, prev.powerups.wand - 1) } }));
    powerupsUsedRef.current += 1;
    emit('powerup_use', { powerup: 'wand', level: levelIndex });
    audio.wand();
    announce(tr(picks.length === 1 ? 'announce.wandOne' : 'announce.wand', { arrows: picks.length }));
    picks.forEach((a, i) => schedule(() => {
      if (!inputLockedRef.current) removeArrowById(a.id, 'slide');
    }, i * 430));
  }
  function toggleGuides() {
    if (modal || inputLockedRef.current) return;
    setShowGuides(v => !v); audio.click();
  }

  function revive() {
    if (revived) return;
    if (mode === 'daily' && dailyBeforeFailRef.current) {
      // The same attempt continues, so the defeat no longer stands.
      const next = { ...saveRef.current, daily: dailyBeforeFailRef.current };
      dailyBeforeFailRef.current = null;
      saveRef.current = next;
      setSave(next);
    }
    inputLockedRef.current = false;
    setRevived(true); heartsRef.current = 2; setHearts(2);
    setModal(null); audio.heart(); showToast(tr('toast.revived'));
    announce(tr('announce.revived'));
  }
  function nextLevel() {
    audio.click();
    if (mode === 'endless') { startEndless(endlessN + 1); return; }
    if (mode === 'daily') { goToMenu(); return; }
    if (mode === 'tutorial') {
      if (levelIndex < TUTORIAL_LEVEL_COUNT - 1) startTutorialStep(levelIndex + 1);
      else goToMenu();
      return;
    }
    if (levelIndex < LEVELS.length - 1) startLevel(levelIndex + 1);
    else goToMenu();
  }


  function pause() {
    if (inputLockedRef.current) return;
    audio.click();
    setModal('pause');
  }
  function resume() { setModal(null); }

  function setLocale(next) {
    const value = normaliseLocale(next);
    setSave(prev => ({ ...prev, locale: value }));
    emit('language_changed', { locale: value });
  }

  /**
   * Share the board that was just completed. The summary is built from values
   * already in memory, so it works offline and needs no server.
   */
  async function shareToday() {
    const nav = typeof navigator !== 'undefined' ? navigator : null;
    const result = await shareResult(nav, localeRef.current, shareSummary);
    if (result.method === 'failed') showToast(tr('common.shareFailed'));
    return result;
  }

  /**
   * Toggle one consent purpose.
   *
   * Revoking is immediate: the queued telemetry is dropped in the same tick so
   * a purpose the player just switched off cannot be flushed later.
   */
  function toggleConsent(purpose) {
    const granted = !hasConsent(saveRef.current, purpose);
    const next = setConsent(saveRef.current, purpose, granted);
    saveRef.current = next;
    setSave(next);
    if (!granted) {
      clearQueue();
      clearCrashQueue();
    }
    showToast(t(localeRef.current, 'toast.consentUpdated'));
    if (granted) {
      // A newly granted purpose may flush whatever was already queued.
      flush(next);
      flushCrashes(next);
    }
  }

  /** Download the save as a JSON file the player owns outright. */
  function exportSaveToFile() {
    try {
      const blob = new Blob([serialiseSave(saveRef.current)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'arrow-escape-save.json';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      showToast(t(localeRef.current, 'toast.exported'));
      return true;
    } catch {
      showToast(t(localeRef.current, 'toast.exportFailed'));
      return false;
    }
  }

  /** Delete the cloud record. Local progress is deliberately left alone. */
  async function deleteCloudBackup() {
    if (authUser?.uid && firebaseReady) {
      const result = await deleteRemoteSave(authUser.uid);
      showToast(t(localeRef.current, result.ok ? 'toast.cloudDeleted' : 'toast.cloudUnavailable'));
      return result.ok;
    }
    const ok = await removeCloudData(saveRef.current);
    showToast(t(localeRef.current, ok ? 'toast.cloudDeleted' : 'toast.cloudUnavailable'));
    return ok;
  }

  /** Monotonically merge local + Firestore save so progress is never lost. */
  const syncWithCloud = useCallback(async (user, silent = false) => {
    if (!user?.uid || !firebaseReady) return false;
    const remote = await loadRemoteSave(user.uid);
    if (!remote.ok) {
      if (!silent) showToast(t(localeRef.current, 'toast.syncFailed'));
      return false;
    }
    const merged = remote.save ? mergeSaves(saveRef.current, remote.save) : saveRef.current;
    saveRef.current = merged;
    setSave(merged);
    persistSave(merged);
    const written = await writeRemoteSave(user.uid, merged);
    if (!written.ok) {
      if (!silent) showToast(t(localeRef.current, 'toast.syncFailed'));
      return false;
    }
    hasSyncedOnceRef.current = true;
    if (!silent) showToast(t(localeRef.current, 'toast.synced'));
    return true;
  }, [firebaseReady]);

  // Automatically back up progress to Firestore whenever save updates while
  // signed in, after the initial sign-in merge has completed. Debounced to keep
  // writes cheap during rapid taps or power-up changes.
  useEffect(() => {
    if (!authUser?.uid || !firebaseReady || !hasSyncedOnceRef.current) return undefined;
    const timer = setTimeout(() => {
      void writeRemoteSave(authUser.uid, saveRef.current);
    }, 1200);
    return () => clearTimeout(timer);
  }, [save, authUser, firebaseReady]);

  useEffect(() => {
    if (!firebaseReady) return undefined;
    let active = true;
    let unsubscribe = () => {};
    subscribeAuthState(user => {
      if (!active) return;
      setAuthUser(user);
      if (user) void syncWithCloud(user, true);
    }).then(fn => {
      if (active) unsubscribe = fn;
      else fn?.();
    }).catch(() => {});
    return () => { active = false; unsubscribe?.(); };
  }, [firebaseReady, syncWithCloud]);

  async function signInGoogle() {
    if (!firebaseReady || authBusy) return false;
    setAuthBusy(true);
    try {
      const result = await firebaseSignInWithGoogle();
      if (!result.ok || !result.user) {
        showToast(t(localeRef.current, 'toast.signInFailed'));
        return false;
      }
      setAuthUser(result.user);
      await syncWithCloud(result.user, true);
      showToast(t(localeRef.current, 'toast.signedIn', { name: result.user.displayName }));
      return true;
    } finally {
      setAuthBusy(false);
    }
  }

  async function signOutGoogle() {
    if (authBusy) return false;
    setAuthBusy(true);
    try {
      await firebaseSignOutGoogle();
      hasSyncedOnceRef.current = false;
      setAuthUser(null);
      showToast(t(localeRef.current, 'toast.signedOut'));
      return true;
    } finally {
      setAuthBusy(false);
    }
  }

  async function syncNow() {
    if (!authUser || authBusy) return false;
    setAuthBusy(true);
    try {
      return await syncWithCloud(authUser, false);
    } finally {
      setAuthBusy(false);
    }
  }

  const today = dailyDate();
  const dailyInfo = dailyStatus(save, today);
  const unlockedList = evaluateAchievements(save.achievements?.counters || {});
  const shareSummary = buildShareSummary({
    levelIndex,
    daily: mode === 'daily',
    dateString: mode === 'daily' ? (levelCfg.date || today) : null,
    stars: starsForRun({ hearts, relaxed: save.relaxed === true, revived }),
    score,
    moves,
    hearts,
    powerupsUsed: powerupsUsedRef.current,
  });

  const menuProps = {
    save,
    clock,
    onStartLevel: startLevel,
    onReplayTutorial: startTutorial,
    onStartEndless: startEndless,
    onClaimGift: claimFreeGift,
    onToggleSound: () => toggleSetting('sound'),
    onToggleSetting: toggleSetting,
    onSetVolume: setVolume,
    onReset: resetProgress,
    onStartDaily: startDaily,
    onSetLocale: setLocale,
    onToggleConsent: toggleConsent,
    onExportSave: exportSaveToFile,
    onDeleteCloud: deleteCloudBackup,
    authUser,
    authBusy,
    firebaseReady,
    onSignInGoogle: signInGoogle,
    onSignOutGoogle: signOutGoogle,
    onSyncNow: syncNow,
    dailyInfo,
    unlocked: unlockedList,
    newlyUnlocked,
    toast,
    highContrast: save.highContrast,
  };
  const gameProps = {
    screen, save, levelCfg, levelData, isGenerating, showGenerationSpinner,
    mode, levelIndex, endlessN, arrows, totalArrows, hearts, score, moves, combo,
    exiting, flashId, shakeId, collision, hintId, eraserMode, showGuides, modal,
    confetti, revived, winReward, toast, floating, size, boardPx,
    boardRef, boardTransformRef, viewRef, fitScreen, zoomCenter, zoomPercent, isZoomedIn,
    onPointerDown, onPointerMove, onPointerUp, selectArrow, restartLevel, goToMenu,
    toggleSetting, setVolume, resetProgress, useHint, toggleEraser, useWand, toggleGuides,
    revive, nextLevel, pause, resume, canUndo, undoMove, dismissCoach,
    shareToday, shareSummary, newlyUnlocked, powerupsUsed, locale: localeRef.current,
    chapter: getChapter(levelIndex),
    announcement,
  };
  return { screen, menuProps, gameProps };
}

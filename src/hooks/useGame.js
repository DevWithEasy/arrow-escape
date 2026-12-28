import { useCallback, useEffect, useRef, useState } from 'react';
import { generateLevel, endlessConfig, buildOccupied, checkRay, findFreeArrows, rayCells, DIRS } from '../game/generator.js';
import { LEVELS } from '../game/levelConfigs.js';
import { requestLevelInWorker, shouldUseGeneratorWorker } from '../game/levelGeneratorClient.js';
import { audio } from '../game/audio.js';
import { claimGift, formatGiftCooldown, getComboMultiplier, getLevelClearReward } from '../game/economy.js';
import { CELL, ESCAPE_MS } from '../game/constants.js';
import { createDefaultSave, loadSave, persistSave } from '../game/save.js';
import { haptic } from '../game/haptics.js';
import { useRunTimers } from './useRunTimers.js';
import { useBoardView } from './useBoardView.js';
import { useKeyboardShortcuts } from './useKeyboardShortcuts.js';

// Owns game state, level lifecycle, persistence and gameplay actions. The
// component tree only renders the values/actions returned here.
export function useGame() {

  const [save, setSave] = useState(loadSave);
  const [screen, setScreen] = useState('menu'); // menu | game
  const [mode, setMode] = useState('levels'); // levels | endless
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
  const [floating, setFloating] = useState([]);
  const [runId, setRunId] = useState(0);
  const [clock, setClock] = useState(() => Date.now());

  const arrowsRef = useRef(arrows); arrowsRef.current = arrows;
  const heartsRef = useRef(hearts); heartsRef.current = hearts;
  const saveRef = useRef(save); saveRef.current = save;
  const scoreRef = useRef(0);
  const movesRef = useRef(0);
  const comboRef = useRef(0);
  const inputLockedRef = useRef(false);
  const winScheduledRef = useRef(false);
  const generationRequestRef = useRef(null);
  const generationTokenRef = useRef(0);
  const generationTimerRef = useRef(null);
  const onArrowClickRef = useRef(null);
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
  useEffect(() => { audio.enabled = save.sound; }, [save.sound]);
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
  } = useBoardView({ screen, runId, boardPx, modal, inputLockedRef, schedule });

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
      showToast(`Next gift in ${formatGiftCooldown(result.status.remaining)}`);
      return;
    }
    saveRef.current = result.save;
    setSave(result.save);
    audio.pop();
    feedback(20);
    showToast('Free gift claimed: +2 Hint, +1 Eraser, +1 Wand 🎁');
  }

  function toggleSetting(key) {
    const next = { ...saveRef.current, [key]: !saveRef.current[key] };
    saveRef.current = next;
    setSave(next);
  }

  function resetProgress() {
    if (!window.confirm('Reset all progress?')) return;
    const current = saveRef.current;
    const fresh = {
      ...createDefaultSave(current.sound),
      haptics: current.haptics,
      highContrast: current.highContrast,
      relaxed: current.relaxed,
    };
    saveRef.current = fresh;
    setSave(fresh);
    goToMenu();
    showToast('Progress reset');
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
      setEraserMode(false); setHintId(null); setCollision(null); setFlashId(null); setShakeId(null); setFloating([]); setToast(null);
      winScheduledRef.current = false;
    };

    const failGeneration = error => {
      clearGenerationTimer();
      generationRequestRef.current = null;
      inputLockedRef.current = true;
      setIsGenerating(false); setShowGenerationSpinner(false);
      setModal(null); setScreen('menu');
      if (error) console.error('Level generation failed', error);
      showToast('Could not generate a valid level. Please retry.');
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
      setRunId(r => r + 1);
      setIsGenerating(false); setShowGenerationSpinner(false);
      setScreen('game');
      audio.click();
      if (restart) showToast('Level restarted');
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
  function startEndless(n) { startWithCfg(endlessConfig(n), 0, 'endless', n); }
  function restartLevel() { startWithCfg(levelCfg, levelIndex, mode, endlessN, true); }
  function goToMenu() {
    cancelGeneration();
    invalidateRun();
    clearTimers();
    setIsGenerating(false); setShowGenerationSpinner(false);
    inputLockedRef.current = true;
    resetGestures();
    comboRef.current = 0; setCombo(0);
    setModal(null); setConfetti(false); setEraserMode(false); setToast(null);
    setScreen('menu');
  }

  function handleWin() {
    if (arrowsRef.current.length !== 0 || winScheduledRef.current) return;
    winScheduledRef.current = true;
    inputLockedRef.current = true;
    setEraserMode(false);
    audio.win(); feedback([20, 40, 20]); setConfetti(true);
    const starsEarned = Math.max(1, Math.min(3, heartsRef.current));
    const finalScore = scoreRef.current;
    const scoreKey = mode === 'levels' ? `level-${levelIndex}` : `endless-${endlessN}`;
    const clearReward = getLevelClearReward(levelIndex, mode);
    const earnedMilestone = Boolean(clearReward.hint);
    setWinReward(earnedMilestone);
    setSave(prev => {
      const bestScores = {
        ...(prev.bestScores || {}),
        [scoreKey]: Math.max(prev.bestScores?.[scoreKey] || 0, finalScore),
      };
      if (mode === 'levels') {
        const stars = { ...prev.stars, [levelIndex]: Math.max(prev.stars[levelIndex] || 0, starsEarned) };
        const unlocked = Math.min(LEVELS.length - 1, Math.max(prev.unlocked, levelIndex + 1));
        const powerups = earnedMilestone ? {
          ...prev.powerups,
          hint: prev.powerups.hint + clearReward.hint,
        } : prev.powerups;
        return { ...prev, stars, unlocked, bestScores, powerups, lastPlayed: Math.min(LEVELS.length - 1, levelIndex + 1) };
      }
      return { ...prev, endlessBest: Math.max(prev.endlessBest, endlessN), bestScores };
    });
    setModal('complete');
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
    if (remaining.length === 0) schedule(handleWin, animMode === 'erase' ? 620 : ESCAPE_MS + 150);
  }

  function dismissCoach() {
    if (mode !== 'levels' || levelIndex !== 0 || saveRef.current.coachSeen) return;
    const next = { ...saveRef.current, coachSeen: true };
    saveRef.current = next;
    setSave(next);
  }

  function onArrowClick(arrow) {
    if (suppressClickRef.current || modal || inputLockedRef.current) return;
    if (!arrowsRef.current.some(a => a.id === arrow.id)) return;
    dismissCoach();
    if (eraserMode) {
      if ((saveRef.current.powerups.eraser || 0) <= 0) {
        setEraserMode(false);
        showToast('Out of Erasers! Get free ones in the menu 🎁');
        return;
      }
      // Deduct only when an arrow is actually erased, never on toggle/restart.
      setSave(prev => ({ ...prev, powerups: { ...prev.powerups, eraser: Math.max(0, prev.powerups.eraser - 1) } }));
      setEraserMode(false);
      removeArrowById(arrow.id, 'erase');
      showToast('Erased!');
      return;
    }
    const occ = buildOccupied(arrowsRef.current, size);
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
    showToast(relaxed ? 'Relaxed mode — no heart lost' : blocker?.cage ? 'Blocked by cage! −1 ❤️' : 'Wrong Click! −1 ❤️');
    if (!relaxed && nh <= 0) {
      // Lock immediately; the modal delay must not allow extra clicks.
      inputLockedRef.current = true;
      setEraserMode(false);
      schedule(() => { setModal('hearts'); audio.lose(); }, 720);
    }
  }
  onArrowClickRef.current = onArrowClick;
  useKeyboardShortcuts({
    screen,
    inputLockedRef,
    actions: {
      modal, eraserMode, isGenerating, useHint, toggleEraser, useWand, toggleGuides, restartLevel,
      zoomCenter, fitScreen, goToMenu,
      resume: () => { setModal(null); audio.click(); },
      cancelEraser: () => { setEraserMode(false); audio.click(); showToast('Eraser cancelled'); },
    },
  });

  // ---------- Power-ups ----------
  function useHint() {
    if (modal || inputLockedRef.current) return;
    dismissCoach();
    if (saveRef.current.powerups.hint <= 0) { showToast('Out of Hints! Get free ones in the menu 🎁'); return; }
    const free = findFreeArrows(arrowsRef.current, size, { cage });
    if (!free.length) { showToast('No free arrow — try Eraser!'); return; }
    const pick = free[0];
    setSave(prev => ({ ...prev, powerups: { ...prev.powerups, hint: Math.max(0, prev.powerups.hint - 1) } }));
    setHintId(pick.id); audio.hint();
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
    if (eraserMode) { setEraserMode(false); showToast('Eraser cancelled'); return; }
    if (saveRef.current.powerups.eraser <= 0) { showToast('Out of Erasers! Get free ones in the menu 🎁'); return; }
    // The charge is deducted in onArrowClick only after a real erase.
    setEraserMode(true); audio.click(); showToast('Eraser ready — tap any arrow!');
  }
  function useWand() {
    if (modal || inputLockedRef.current) return;
    dismissCoach();
    if (saveRef.current.powerups.wand <= 0) { showToast('Out of Wands! Get free ones in the menu 🎁'); return; }
    const picks = []; let rem = [...arrowsRef.current];
    for (let i = 0; i < 3; i++) {
      const free = findFreeArrows(rem, size, { cage });
      if (!free.length) break;
      picks.push(free[0]); rem = rem.filter(a => a.id !== free[0].id);
    }
    if (!picks.length) { showToast('No free arrows for the Wand'); return; }
    setSave(prev => ({ ...prev, powerups: { ...prev.powerups, wand: Math.max(0, prev.powerups.wand - 1) } }));
    audio.wand();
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
    inputLockedRef.current = false;
    setRevived(true); heartsRef.current = 2; setHearts(2);
    setModal(null); audio.heart(); showToast('Revived with 2 hearts! ❤️');
  }
  function nextLevel() {
    audio.click();
    if (mode === 'endless') { startEndless(endlessN + 1); return; }
    if (levelIndex < LEVELS.length - 1) startLevel(levelIndex + 1);
    else goToMenu();
  }


  function pause() {
    if (inputLockedRef.current) return;
    audio.click();
    setModal('pause');
  }
  function resume() { setModal(null); }

  const menuProps = {
    save,
    clock,
    onStartLevel: startLevel,
    onStartEndless: startEndless,
    onClaimGift: claimFreeGift,
    onToggleSound: () => toggleSetting('sound'),
    onReset: resetProgress,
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
    toggleSetting, resetProgress, useHint, toggleEraser, useWand, toggleGuides,
    revive, nextLevel, pause, resume,
  };
  return { screen, menuProps, gameProps };
}

import React from 'react';
import { findFreeArrows } from '../game/generator.js';
import { getComboMultiplier } from '../game/economy.js';
import { CELL, COLORBLIND_PALETTE, MONOCHROME_COLOR } from '../game/constants.js';
import { ArrowShape, ExitingArrow, CoachMark } from './ArrowShape.jsx';
import { ZoomControls } from './ZoomControls.jsx';
import { DotGrid, RescueCage, SightLines } from './GameBoard.jsx';
import { PowerButton } from './PowerButton.jsx';
import { GameHud } from './GameHud.jsx';
import { GameModals } from './Modals.jsx';
import { LiveAnnouncer } from './LiveAnnouncer.jsx';
import { formatLevelLabel, normaliseLocale, t } from '../game/i18n.js';

export function GameScreen({ game }) {
  const {
    screen, save, levelCfg, levelData, isGenerating, mode, levelIndex, endlessN,
    arrows, totalArrows, hearts, score, moves, combo, exiting, flashId, shakeId,
    collision, hintId, eraserMode, showGuides, modal, confetti, revived, winReward,
    toast, floating, size, boardPx, boardRef, boardTransformRef, viewRef, fitScreen,
    zoomCenter, zoomPercent, isZoomedIn, onPointerDown, onPointerMove, onPointerUp,
    selectArrow, restartLevel, goToMenu, toggleSetting, useHint,
    toggleEraser, useWand, toggleGuides, revive, nextLevel, pause, resume, canUndo, undoMove, dismissCoach,
    chapter, announcement, locale: localeProp,
    shareToday, shareSummary, newlyUnlocked, powerupsUsed,
  } = game;
  const locale = normaliseLocale(localeProp ?? save.locale);

  const activeCells = levelData?.activeCells || [];
  const cage = levelData?.cage || null;
  const animal = levelCfg.animal || null;
  const isComplete = arrows.length === 0 && totalArrows > 0;
  const cleared = totalArrows - arrows.length;
  const progress = totalArrows ? cleared / totalArrows : 0;
  const scoreKey = mode === 'levels' ? `level-${levelIndex}` : `endless-${endlessN}`;
  const bestScore = save.bestScores?.[scoreKey] || 0;
  const comboMultiplier = getComboMultiplier(combo);
  const isTutorialLevel = mode === 'tutorial' && levelCfg.tutorial === true;
  const tutorialDismissed = save.tutorial?.completed === true || save.tutorial?.dismissedStep === levelIndex;
  const showCoach = screen === 'game' && !isGenerating && isTutorialLevel && !tutorialDismissed && !modal && arrows.length > 0;
  const coachArrow = showCoach ? findFreeArrows(arrows, size, { cage })[0] || null : null;
  function getArrowColor(arrow) {
    if (save.highContrast) {
      const index = Math.abs(Number(arrow.id) || 0) % COLORBLIND_PALETTE.length;
      return COLORBLIND_PALETTE[index];
    }
    if (save.monochrome === true) return MONOCHROME_COLOR;
    return arrow.color;
  }


  return (
    <div className={`game-shell h-[100dvh] flex flex-col overflow-hidden select-none p-2 gap-2 ${chapter.theme} ${save.highContrast ? 'high-contrast' : ''}`}>
      <GameHud
        mode={mode}
        endlessN={endlessN}
        levelIndex={levelIndex}
        hearts={hearts}
        score={score}
        sound={save.sound}
        onPause={pause}
        onToggleSound={() => toggleSetting('sound')}
        onRestart={restartLevel}
        onFit={fitScreen}
        cleared={cleared}
        totalArrows={totalArrows}
        progress={progress}
        moves={moves}
        levelLabel={formatLevelLabel(locale, levelCfg.label)}
        eraserMode={eraserMode}
        canUndo={canUndo}
        onUndo={undoMove}
        chapter={chapter}
        locale={locale}
      />

      {/* Board */}
      <div ref={boardRef} data-board className={`board-surface game-board w-full max-w-4xl mx-auto relative flex-1 overflow-hidden dot-bg touch-none ${eraserMode ? 'cursor-crosshair' : ''} ${shakeId != null ? 'board-shake' : ''}`}
        onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}>
        <div ref={boardTransformRef} className="board-transform absolute left-0 top-0" style={{ width: boardPx, height: boardPx, transform: `translate3d(${viewRef.current.tx}px, ${viewRef.current.ty}px, 0) scale(${viewRef.current.scale})`, transformOrigin: '0 0' }}>
          <svg data-board-svg width={boardPx} height={boardPx} viewBox={`0 0 ${boardPx} ${boardPx}`} className="block overflow-visible">
            {/* Dot grid (active cells only — reveals the shape) */}
            <DotGrid cells={activeCells} />
            {/* Optional grid lines (Ruler mode) */}
            {showGuides && (
              <g stroke={save.highContrast ? '#cbd5e1' : 'rgba(67, 56, 202, 0.14)'} strokeWidth="1">
                {Array.from({ length: size + 1 }, (_, i) => <line key={`v${i}`} x1={i * CELL} y1="0" x2={i * CELL} y2={boardPx} />)}
                {Array.from({ length: size + 1 }, (_, i) => <line key={`h${i}`} x1="0" y1={i * CELL} x2={boardPx} y2={i * CELL} />)}
              </g>
            )}
            {/* Sightlines (Ruler mode) */}
            <SightLines arrows={arrows} size={size} enabled={showGuides} getColor={getArrowColor} />
            {/* Rescue cage + animal */}
            <RescueCage cage={cage} animal={animal} isComplete={isComplete} />
            {/* Arrows */}
            {arrows.map(a => {
              const isFlash = flashId === a.id;
              const isShake = shakeId === a.id;
              const isHint = hintId === a.id;
              const color = isFlash ? '#ef4444' : isHint ? (save.highContrast ? '#15803d' : '#10b981') : getArrowColor(a);
              const cls = `${isShake ? 'animate-shake' : ''} ${isHint ? 'animate-hint' : ''}`;
              return <ArrowShape key={a.id} arrow={a} color={color} className={cls} onSelect={selectArrow} locale={locale} />;
            })}
            {/* Hint marker: shape + letter, so the cue does not rely on colour alone. */}
            {hintId != null && (() => {
              const hinted = arrows.find(a => a.id === hintId);
              if (!hinted) return null;
              const [hr, hc] = hinted.cells[hinted.cells.length - 1];
              const hx = (hc + 0.5) * CELL, hy = (hr + 0.5) * CELL;
              return (
                <g className="hint-marker" pointerEvents="none" aria-hidden="true" data-feedback="hint">
                  <circle cx={hx} cy={hy} r={CELL * 0.46} fill="none" stroke={save.highContrast ? '#15803d' : '#059669'} strokeWidth="3" strokeDasharray="7 5" />
                  <circle cx={hx + CELL * 0.42} cy={hy - CELL * 0.42} r={CELL * 0.2} fill={save.highContrast ? '#15803d' : '#059669'} />
                  <text x={hx + CELL * 0.42} y={hy - CELL * 0.36} textAnchor="middle" fontSize={CELL * 0.26} fontWeight="900" fill="#ffffff">H</text>
                </g>
              );
            })()}
            {/* Exiting arrows */}
            {exiting.map(e => <ExitingArrow key={e.key} arrow={e.arrow} dx={e.dx} dy={e.dy} mode={e.mode} color={getArrowColor(e.arrow)} />)}
            {coachArrow && <CoachMark arrow={coachArrow} />}
            {/* Collision X */}
            {collision && (
              <g transform={`translate(${(collision.c + 0.5) * CELL}, ${(collision.r + 0.5) * CELL})`} data-feedback="blocked"><g className="animate-xpop">
                <circle r={CELL * 0.42} fill="rgba(239,68,68,0.15)" />
                <line x1={-CELL * 0.22} y1={-CELL * 0.22} x2={CELL * 0.22} y2={CELL * 0.22} stroke="#ef4444" strokeWidth="5" strokeLinecap="round" />
                <line x1={CELL * 0.22} y1={-CELL * 0.22} x2={-CELL * 0.22} y2={CELL * 0.22} stroke="#ef4444" strokeWidth="5" strokeLinecap="round" />
              </g></g>
            )}
            {/* Floating score */}
            {floating.map(f => (
              <text key={f.id} x={f.x} y={f.y} textAnchor="middle" fontSize="19" fontWeight="800" fill={save.highContrast ? '#14532d' : '#15803d'} className="animate-float-up" style={{ pointerEvents: 'none' }}>{f.text}</text>
            ))}
          </svg>
        </div>

        {comboMultiplier > 1 && (
          <div
            key={combo}
            aria-live="polite"
            data-feedback="combo"
            className="game-combo animate-combo-flash absolute left-2.5 top-2.5 z-raised"
          >
            {t(locale, 'hud.combo', { multiplier: comboMultiplier, combo })}
          </div>
        )}

        {coachArrow && (
          <div role="status" data-coach className="game-coach pointer-events-none absolute left-1/2 bottom-3 z-raised -translate-x-1/2">
            <span className="game-coach-line">{t(locale, `tutorial.${levelIndex + 1}.objective`)}</span>
            <span className="game-coach-line">{t(locale, `tutorial.${levelIndex + 1}.coach`)}</span>
            <button type="button" onClick={dismissCoach} onPointerDown={event => event.stopPropagation()} className="game-coach-btn pointer-events-auto">{t(locale, 'coach.gotIt')}</button>
          </div>
        )}

        {/* Zoom controls and a mobile-visible fit indicator when zoomed in. */}
        <ZoomControls
          onZoomIn={() => zoomCenter(1.25)}
          onZoomOut={() => zoomCenter(0.8)}
          onFit={fitScreen}
          zoomedIn={isZoomedIn}
          zoomPercent={zoomPercent}
          locale={locale}
        />

        {/* Toast */}
        {toast && (
          <div key={toast.id} role="status" aria-live="polite" className="game-toast animate-toast absolute left-1/2 bottom-3 z-toast">
            {toast.text}
          </div>
        )}
      </div>

      {/* Power-up toolbar */}
      <footer className="game-power-dock shrink-0 z-sticky">
        <div className="grid grid-cols-4 gap-2 max-w-md mx-auto">
          <PowerButton locale={locale} label={t(locale, 'power.hint')} icon="bulb" count={save.powerups.hint} onClick={useHint} />
          <PowerButton locale={locale} label={t(locale, 'power.eraser')} icon="eraser" count={save.powerups.eraser} onClick={toggleEraser} active={eraserMode} />
          <PowerButton locale={locale} label={t(locale, 'power.wand')} icon="wand" count={save.powerups.wand} onClick={useWand} />
          <PowerButton locale={locale} label={t(locale, 'power.guide')} icon="ruler" count={null} onClick={toggleGuides} active={showGuides} toggle />
        </div>
      </footer>

      <LiveAnnouncer polite={announcement.polite} assertive={announcement.assertive} />

      <GameModals
        confetti={confetti}
        modal={modal}
        revived={revived}
        animal={animal}
        hearts={hearts}
        score={score}
        moves={moves}
        bestScore={bestScore}
        winReward={winReward}
        mode={mode}
        endlessN={endlessN}
        levelIndex={levelIndex}
        save={save}
        locale={locale}
        onShare={shareToday}
        shareSummary={shareSummary}
        newlyUnlocked={newlyUnlocked}
        powerupsUsed={powerupsUsed}
        onResume={resume}
        onRestart={restartLevel}
        onMenu={goToMenu}
        onRevive={revive}
        onNextLevel={nextLevel}
      />
    </div>
  );
}

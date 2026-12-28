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

export function GameScreen({ game }) {
  const {
    screen, save, levelCfg, levelData, isGenerating, mode, levelIndex, endlessN,
    arrows, totalArrows, hearts, score, moves, combo, exiting, flashId, shakeId,
    collision, hintId, eraserMode, showGuides, modal, confetti, revived, winReward,
    toast, floating, size, boardPx, boardRef, boardTransformRef, viewRef, fitScreen,
    zoomCenter, zoomPercent, isZoomedIn, onPointerDown, onPointerMove, onPointerUp,
    selectArrow, restartLevel, goToMenu, toggleSetting, resetProgress, useHint,
    toggleEraser, useWand, toggleGuides, revive, nextLevel, pause, resume,
  } = game;

  const activeCells = levelData?.activeCells || [];
  const cage = levelData?.cage || null;
  const animal = levelCfg.animal || null;
  const isComplete = arrows.length === 0 && totalArrows > 0;
  const cleared = totalArrows - arrows.length;
  const progress = totalArrows ? cleared / totalArrows : 0;
  const scoreKey = mode === 'levels' ? `level-${levelIndex}` : `endless-${endlessN}`;
  const bestScore = save.bestScores?.[scoreKey] || 0;
  const comboMultiplier = getComboMultiplier(combo);
  const showCoach = screen === 'game' && !isGenerating && mode === 'levels' && levelIndex === 0 && !save.coachSeen && !modal && arrows.length > 0;
  const coachArrow = showCoach ? findFreeArrows(arrows, size, { cage })[0] || null : null;
  function getArrowColor(arrow) {
    if (save.highContrast) {
      const index = Math.abs(Number(arrow.id) || 0) % COLORBLIND_PALETTE.length;
      return COLORBLIND_PALETTE[index];
    }
    if (save.monochrome !== false) return MONOCHROME_COLOR;
    return arrow.color;
  }


  return (
    <div className={`h-[100dvh] flex flex-col overflow-hidden bg-white select-none ${save.highContrast ? 'high-contrast' : ''}`}>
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
        levelLabel={levelCfg.label}
        eraserMode={eraserMode}
      />

      {/* Board */}
      <div ref={boardRef} className={`relative flex-1 overflow-hidden dot-bg touch-none ${eraserMode ? 'cursor-crosshair' : ''} ${shakeId != null ? 'board-shake' : ''}`}
        onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}>
        <div ref={boardTransformRef} className="absolute left-0 top-0" style={{ width: boardPx, height: boardPx, transform: `translate(${viewRef.current.tx}px, ${viewRef.current.ty}px) scale(${viewRef.current.scale})`, transformOrigin: '0 0' }}>
          <svg width={boardPx} height={boardPx} viewBox={`0 0 ${boardPx} ${boardPx}`} className="block overflow-visible">
            {/* Dot grid (active cells only — reveals the shape) */}
            <DotGrid cells={activeCells} />
            {/* Optional grid lines (Ruler mode) */}
            {showGuides && (
              <g stroke="#e2e8f0" strokeWidth="1">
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
              const color = isFlash ? '#ef4444' : isHint ? '#22c55e' : getArrowColor(a);
              const cls = `${isShake ? 'animate-shake' : ''} ${isHint ? 'animate-hint' : ''}`;
              return <ArrowShape key={a.id} arrow={a} color={color} className={cls} onSelect={selectArrow} />;
            })}
            {/* Exiting arrows */}
            {exiting.map(e => <ExitingArrow key={e.key} arrow={e.arrow} dx={e.dx} dy={e.dy} mode={e.mode} color={getArrowColor(e.arrow)} />)}
            {coachArrow && <CoachMark arrow={coachArrow} />}
            {/* Collision X */}
            {collision && (
              <g transform={`translate(${(collision.c + 0.5) * CELL}, ${(collision.r + 0.5) * CELL})`}><g className="animate-xpop">
                <circle r={CELL * 0.42} fill="rgba(239,68,68,0.15)" />
                <line x1={-CELL * 0.22} y1={-CELL * 0.22} x2={CELL * 0.22} y2={CELL * 0.22} stroke="#ef4444" strokeWidth="5" strokeLinecap="round" />
                <line x1={CELL * 0.22} y1={-CELL * 0.22} x2={-CELL * 0.22} y2={CELL * 0.22} stroke="#ef4444" strokeWidth="5" strokeLinecap="round" />
              </g></g>
            )}
            {/* Floating score */}
            {floating.map(f => (
              <text key={f.id} x={f.x} y={f.y} textAnchor="middle" fontSize="19" fontWeight="800" fill="#16a34a" className="animate-float-up" style={{ pointerEvents: 'none' }}>{f.text}</text>
            ))}
          </svg>
        </div>

        {comboMultiplier > 1 && (
          <div key={combo} aria-live="polite" className="absolute left-2 top-2 z-10 animate-pop bg-slate-900/90 text-white font-black text-xs px-3 py-2 rounded-2xl shadow-lg">
            ×{comboMultiplier}! · {combo} combo
          </div>
        )}

        {coachArrow && (
          <div role="status" className="pointer-events-none absolute left-1/2 bottom-3 z-10 -translate-x-1/2 max-w-[90%] rounded-2xl bg-amber-400 px-4 py-2 text-center text-xs font-black text-slate-900 shadow-lg">
            Tap a free arrow to slide it out
          </div>
        )}

        {/* Zoom controls and a mobile-visible fit indicator when zoomed in. */}
        <ZoomControls
          onZoomIn={() => zoomCenter(1.25)}
          onZoomOut={() => zoomCenter(0.8)}
          onFit={fitScreen}
          zoomedIn={isZoomedIn}
          zoomPercent={zoomPercent}
        />

        {/* Toast */}
        {toast && (
          <div key={toast.id} role="status" aria-live="polite" className="animate-toast absolute left-1/2 bottom-3 z-20 bg-slate-900 text-white font-extrabold text-sm px-4 py-2.5 rounded-2xl shadow-xl whitespace-nowrap">
            {toast.text}
          </div>
        )}
      </div>

      {/* Power-up toolbar */}
      <footer className="shrink-0 bg-white border-t border-slate-100 px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] z-20">
        <div className="grid grid-cols-4 gap-2 max-w-md mx-auto">
          <PowerButton label="Hint" icon="bulb" count={save.powerups.hint} onClick={useHint} />
          <PowerButton label="Eraser" icon="eraser" count={save.powerups.eraser} onClick={toggleEraser} active={eraserMode} />
          <PowerButton label="Wand" icon="wand" count={save.powerups.wand} onClick={useWand} />
          <PowerButton label="Guide" icon="ruler" count={null} onClick={toggleGuides} active={showGuides} toggle />
        </div>
      </footer>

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
        onToggleSound={() => toggleSetting('sound')}
        onToggleHaptics={() => toggleSetting('haptics')}
        onToggleMonochrome={() => toggleSetting('monochrome')}
        onToggleHighContrast={() => toggleSetting('highContrast')}
        onToggleRelaxed={() => toggleSetting('relaxed')}
        onReset={resetProgress}
        onResume={resume}
        onRestart={restartLevel}
        onMenu={goToMenu}
        onRevive={revive}
        onNextLevel={nextLevel}
      />
    </div>
  );
}

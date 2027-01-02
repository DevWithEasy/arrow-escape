import React, { useMemo } from 'react';
import { rayCells, DIRS } from '../game/generator.js';
import { CELL } from '../game/constants.js';
import { Sheep, Penguin } from './Animals.jsx';

export const DotGrid = React.memo(function DotGrid({ cells }) {
  // Hundreds of SVG circle nodes force extra style/layout work on every board
  // commit. Two cached paths preserve the sculpted tile sockets and center
  // pivot dots while adding virtually zero DOM overhead.
  const { slotsPath, dotsPath } = useMemo(() => {
    const pad = 2.5;
    const size = CELL - pad * 2;
    const r = 9;
    const slots = [];
    const dots = [];
    for (const [row, col] of cells) {
      const sx = col * CELL + pad;
      const sy = row * CELL + pad;
      slots.push(
        `M ${sx + r} ${sy}`
        + ` h ${size - r * 2}`
        + ` a ${r} ${r} 0 0 1 ${r} ${r}`
        + ` v ${size - r * 2}`
        + ` a ${r} ${r} 0 0 1 ${-r} ${r}`
        + ` h ${-(size - r * 2)}`
        + ` a ${r} ${r} 0 0 1 ${-r} ${-r}`
        + ` v ${-(size - r * 2)}`
        + ` a ${r} ${r} 0 0 1 ${r} ${-r} z`,
      );
      const x = (col + 0.5) * CELL;
      const y = (row + 0.5) * CELL;
      dots.push(`M ${x - 2} ${y} a 2 2 0 1 0 4 0 a 2 2 0 1 0 -4 0`);
    }
    return { slotsPath: slots.join(' '), dotsPath: dots.join(' ') };
  }, [cells]);
  return (
    <g aria-hidden="true" pointerEvents="none">
      <path className="board-cell-slot" d={slotsPath} />
      <path className="board-cell-dot" d={dotsPath} />
    </g>
  );
});

export const SightLines = React.memo(function SightLines({ arrows, size, enabled, getColor }) {
  if (!enabled) return null;
  return <>{arrows.map(a => {
    const head = a.cells[a.cells.length - 1];
    const steps = rayCells(head, a.dir, size).length;
    const { dr, dc } = DIRS[a.dir];
    const x2 = (head[1] + 0.5) * CELL + dc * (steps + 0.4) * CELL;
    const y2 = (head[0] + 0.5) * CELL + dr * (steps + 0.4) * CELL;
    return <line key={`g${a.id}`} x1={(head[1] + 0.5) * CELL} y1={(head[0] + 0.5) * CELL} x2={x2} y2={y2} stroke={getColor ? getColor(a) : a.color} strokeWidth="2.2" strokeDasharray="5 6" opacity="0.38" pointerEvents="none" />;
  })}</>;
});

export const RescueCage = React.memo(function RescueCage({ cage, animal, isComplete }) {
  if (!cage) return null;
  const x = cage.c0 * CELL, y = cage.r0 * CELL;
  const w = (cage.c1 - cage.c0 + 1) * CELL, h = (cage.r1 - cage.r0 + 1) * CELL;
  const bars = [];
  for (let bx = x + 12; bx < x + w - 4; bx += 13) bars.push(bx);
  const doorBars = bars.slice(Math.floor(bars.length / 2));
  const fixedBars = bars.slice(0, Math.floor(bars.length / 2));
  const hingeX = x + w / 2;
  return (
    <g className={`rescue-cage${isComplete ? ' is-complete' : ''}`}>
      {/* Floor glow that pulses once the animal is free. */}
      {isComplete && (
        <ellipse cx={x + w / 2} cy={y + h - 6} rx={w * 0.46} ry={10}
          fill="rgba(34,197,94,0.28)" className="animate-victory" />
      )}
      <rect x={x} y={y} width={w} height={h} rx="12" fill="rgba(254, 243, 199, 0.42)" stroke="#475569" strokeWidth="4.5" />
      {/* Brass rivets give the cage a crafted, playful feel. */}
      {[[x + 6, y + 6], [x + w - 6, y + 6], [x + 6, y + h - 6], [x + w - 6, y + h - 6]].map(([rx, ry], i) => (
        <circle key={i} cx={rx} cy={ry} r="2.8" fill="#d97706" />
      ))}
      <g className="rescue-cage-bars" style={{ opacity: isComplete ? 0.25 : 1, transition: 'opacity .5s ease' }}>
        {fixedBars.map(bx => <line key={bx} x1={bx} y1={y + 4} x2={bx} y2={y + h - 4} stroke="#64748b" strokeWidth="3" />)}
      </g>
      {/* The right half is a hinged door that swings open on rescue. */}
      <g
        className={isComplete ? 'animate-cage-swing' : ''}
        style={{
          transformBox: 'fill-box',
          transformOrigin: `${hingeX - x}px center`,
          transform: isComplete ? undefined : 'rotate(0deg)',
          opacity: isComplete ? 0.2 : 1,
          transition: 'opacity .5s ease',
        }}
      >
        {doorBars.map(bx => <line key={bx} x1={bx} y1={y + 4} x2={bx} y2={y + h - 4} stroke="#94a3b8" strokeWidth="3" />)}
        <line x1={hingeX} y1={y + 4} x2={hingeX} y2={y + h - 4} stroke="#64748b" strokeWidth="2.5" />
      </g>
      {animal === 'sheep'
        ? <Sheep cx={x + w / 2} cy={y + h / 2} s={w * 0.82} happy={isComplete} />
        : <Penguin cx={x + w / 2} cy={y + h / 2} s={w * 0.82} happy={isComplete} />}
    </g>
  );
});

import React from 'react';
import { rayCells, DIRS } from '../game/generator.js';
import { CELL } from '../game/constants.js';
import { Sheep, Penguin } from './Animals.jsx';

export const DotGrid = React.memo(function DotGrid({ cells }) {
  return <>{cells.map(([r, c]) => <circle key={`${r}-${c}`} cx={(c + 0.5) * CELL} cy={(r + 0.5) * CELL} r="1.6" fill="#e2e8f0" />)}</>;
});

export const SightLines = React.memo(function SightLines({ arrows, size, enabled, getColor }) {
  if (!enabled) return null;
  return <>{arrows.map(a => {
    const head = a.cells[a.cells.length - 1];
    const steps = rayCells(head, a.dir, size).length;
    const { dr, dc } = DIRS[a.dir];
    const x2 = (head[1] + 0.5) * CELL + dc * (steps + 0.4) * CELL;
    const y2 = (head[0] + 0.5) * CELL + dr * (steps + 0.4) * CELL;
    return <line key={`g${a.id}`} x1={(head[1] + 0.5) * CELL} y1={(head[0] + 0.5) * CELL} x2={x2} y2={y2} stroke={getColor ? getColor(a) : a.color} strokeWidth="1.8" strokeDasharray="5 6" opacity="0.3" pointerEvents="none" />;
  })}</>;
});

export const RescueCage = React.memo(function RescueCage({ cage, animal, isComplete }) {
  if (!cage) return null;
  const x = cage.c0 * CELL, y = cage.r0 * CELL;
  const w = (cage.c1 - cage.c0 + 1) * CELL, h = (cage.r1 - cage.r0 + 1) * CELL;
  const bars = [];
  for (let bx = x + 12; bx < x + w - 4; bx += 13) bars.push(bx);
  return (
    <g className={`rescue-cage${isComplete ? ' is-complete' : ''}`} style={{ opacity: isComplete ? 0.12 : 1, transition: 'opacity .6s' }}>
      <rect x={x} y={y} width={w} height={h} rx="10" fill="rgba(255,255,255,0.45)" stroke="#64748b" strokeWidth="4" />
      <g
        className="rescue-cage-bars"
        style={{
          transform: isComplete ? `translateY(${-h * 0.8}px)` : 'translateY(0)',
          opacity: isComplete ? 0 : 1,
          transition: 'transform .65s ease, opacity .45s ease',
          transformBox: 'fill-box',
          transformOrigin: 'center',
        }}
      >
        {bars.map(bx => <line key={bx} x1={bx} y1={y + 4} x2={bx} y2={y + h - 4} stroke="#94a3b8" strokeWidth="3" />)}
      </g>
      {animal === 'sheep' ? <Sheep cx={x + w / 2} cy={y + h / 2} s={w * 0.82} happy={isComplete} /> : <Penguin cx={x + w / 2} cy={y + h / 2} s={w * 0.82} happy={isComplete} />}
    </g>
  );
});

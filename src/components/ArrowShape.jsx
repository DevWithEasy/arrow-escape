import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DIRS } from '../game/generator.js';
import { CELL, ESCAPE_MS } from '../game/constants.js';
import { t } from '../game/i18n.js';

export function smoothPath(pts) {
  if (!pts.length) return '';
  let d = `M ${pts[0][0]} ${pts[0][1]}`;
  // Orthogonal maze geometry: preserve long straight runs and make only
  // a tiny rounded join at each right-angle corner, not broad spline bends.
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i - 1], c = pts[i], n = pts[i + 1];
    const incoming = Math.hypot(c[0] - p[0], c[1] - p[1]);
    const outgoing = Math.hypot(n[0] - c[0], n[1] - c[1]);
    if (!incoming || !outgoing) { d += ` L ${c[0]} ${c[1]}`; continue; }
    const radius = Math.min(CELL * 0.055, incoming / 2, outgoing / 2);
    const before = [c[0] - (c[0] - p[0]) / incoming * radius,
      c[1] - (c[1] - p[1]) / incoming * radius];
    const after = [c[0] + (n[0] - c[0]) / outgoing * radius,
      c[1] + (n[1] - c[1]) / outgoing * radius];
    d += ` L ${before[0]} ${before[1]} Q ${c[0]} ${c[1]} ${after[0]} ${after[1]}`;
  }
  if (pts.length > 1) d += ` L ${pts.at(-1)[0]} ${pts.at(-1)[1]}`;
  return d;
}

const arrowGeometryCache = new WeakMap();
export function arrowGeometry(arrow) {
  const cached = arrowGeometryCache.get(arrow);
  if (cached) return cached;
  const pts = arrow.cells.map(([r, c]) => [(c + 0.5) * CELL, (r + 0.5) * CELL]);
  const head = pts[pts.length - 1];
  // Stop rounding before the head: a short straight neck gives a clean,
  // centered join between the sculpted shaft and the arrowhead.
  const neck = [head[0] - DIRS[arrow.dir].dc * CELL * 0.24,
    head[1] - DIRS[arrow.dir].dr * CELL * 0.24];
  const d = `${smoothPath([...pts.slice(0, -1), neck])} L ${head[0]} ${head[1]}`;
  const { dr, dc } = DIRS[arrow.dir];
  const vx = dc, vy = dr; // in xy: x=col, y=row
  const tip = [head[0] + vx * CELL * 0.37, head[1] + vy * CELL * 0.37];
  const base = [head[0] - vx * CELL * 0.08, head[1] - vy * CELL * 0.08];
  const px = -vy, py = vx;
  const w = CELL * 0.21;
  const p1 = [base[0] + px * w, base[1] + py * w];
  const p2 = [base[0] - px * w, base[1] - py * w];
  const geometry = { pts, d, head, tip, headPoints: `${tip[0]},${tip[1]} ${p1[0]},${p1[1]} ${p2[0]},${p2[1]}` };
  arrowGeometryCache.set(arrow, geometry);
  return geometry;
}

// Tactile 3D puzzle arrows: under-bevel shadow + vibrant body + top specular
// highlight, while keeping a fat invisible hit path for effortless tapping.
export const ArrowShape = React.memo(function ArrowShape({ arrow, color, onSelect, className, hit = true, locale = 'en' }) {
  const g = arrowGeometry(arrow);
  const interactive = hit && typeof onSelect === 'function';
  const direction = DIRS[arrow.dir].name.toLowerCase();
  const select = () => onSelect?.(arrow);
  const handleKeyDown = (event) => {
    if (interactive && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      select();
    }
  };
  const shaftWidth = CELL * 0.21;
  return (
    <g
      className={interactive ? [className, 'arrow-interactive'].filter(Boolean).join(' ') : className}
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      aria-label={interactive ? t(locale, `arrow.${direction}`) : undefined}
      onClick={interactive ? select : undefined}
      onKeyDown={handleKeyDown}
      style={interactive ? { cursor: 'pointer' } : undefined}
    >
      {/* 3D under-bevel drop shadow */}
      <g transform="translate(0 2.5)" opacity="0.26" aria-hidden="true">
        <path d={g.d} fill="none" stroke="#0f172a" strokeWidth={shaftWidth + 1} strokeLinecap="round" strokeLinejoin="round" />
        <polygon points={g.headPoints} fill="#0f172a" stroke="#0f172a" strokeWidth="1.8" strokeLinejoin="round" />
      </g>
      {/* Main solid slider body */}
      <path d={g.d} fill="none" stroke={color} strokeWidth={shaftWidth} strokeLinecap="round" strokeLinejoin="round" />
      <polygon points={g.headPoints} fill={color} stroke={color} strokeWidth="1.6" strokeLinejoin="round" />
      {/* Top glossy highlight */}
      <g transform="translate(0 -0.9)" opacity="0.34" aria-hidden="true">
        <path d={g.d} fill="none" stroke="#ffffff" strokeWidth={CELL * 0.062} strokeLinecap="round" strokeLinejoin="round" />
      </g>
      {hit && <path className="arrow-hit" d={g.d} fill="none" stroke="transparent" strokeWidth="48" vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" />}
    </g>
  );
});

function useReducedMotion() {
  const [reduced, setReduced] = useState(() => (
    typeof window !== 'undefined'
    && typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ));
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(query.matches);
    update();
    if (query.addEventListener) query.addEventListener('change', update);
    else query.addListener?.(update);
    return () => {
      if (query.removeEventListener) query.removeEventListener('change', update);
      else query.removeListener?.(update);
    };
  }, []);
  return reduced;
}

const SPARKLE_PARTICLES = [
  { x: -18, y: -8, r: 2.6, delay: 0, duration: 520 },
  { x: 15, y: -17, r: 2.2, delay: 60, duration: 580 },
  { x: 22, y: 4, r: 2.9, delay: 120, duration: 540 },
  { x: -12, y: 17, r: 2.0, delay: 90, duration: 620 },
  { x: 4, y: -24, r: 1.8, delay: 160, duration: 500 },
  { x: -25, y: 8, r: 2.0, delay: 180, duration: 600 },
];

export function ArrowSparkles({ arrow, mode = 'slide', color: colorProp }) {
  const g = arrowGeometry(arrow);
  return (
    <g className="arrow-sparkles" transform={`translate(${g.head[0]} ${g.head[1]})`} aria-hidden="true">
      {SPARKLE_PARTICLES.map((particle, index) => (
        <circle
          key={index}
          className="arrow-sparkle"
          cx={particle.x}
          cy={particle.y}
          r={particle.r}
          fill={index % 2 ? '#ffffff' : mode === 'erase' ? '#f472b6' : colorProp || arrow.color}
          style={{ animationDelay: `${particle.delay}ms`, animationDuration: `${particle.duration}ms` }}
        />
      ))}
    </g>
  );
}

export function CoachMark({ arrow }) {
  if (!arrow) return null;
  const g = arrowGeometry(arrow);
  const xs = g.pts.map(point => point[0]);
  const ys = g.pts.map(point => point[1]);
  const padding = CELL * 0.62;
  const x = Math.min(...xs) - padding;
  const y = Math.min(...ys) - padding;
  return (
    <g className="coach-mark" pointerEvents="none" aria-hidden="true">
      <rect
        x={x} y={y}
        width={Math.max(...xs) - Math.min(...xs) + padding * 2}
        height={Math.max(...ys) - Math.min(...ys) + padding * 2}
        rx={CELL * 0.25}
        className="coach-ring"
        fill="rgba(245, 158, 11, 0.08)" stroke="#f59e0b" strokeWidth="3.2" strokeDasharray="8 6"
      />
    </g>
  );
}

// A moving window along the original curved route makes the tail follow
// every bend; only the head continues straight into the escape ray.
export function ExitingArrow({ arrow, dx, dy, mode, color: colorProp }) {
  const bodyAnimation = useRef(null);
  const headAnimation = useRef(null);
  const pathRef = useRef(null);
  const [length, setLength] = useState(0);
  const reducedMotion = useReducedMotion();
  const g = useMemo(() => arrowGeometry(arrow), [arrow]);
  useEffect(() => {
    if (pathRef.current) setLength(pathRef.current.getTotalLength());
  }, [g.d, reducedMotion]);
  useEffect(() => {
    if (!length || mode === 'erase' || reducedMotion) return;
    // Explicitly start newly inserted SMIL nodes. Otherwise some browsers
    // resolve their default begin against the SVG document's old timeline.
    const frame = requestAnimationFrame(() => {
      bodyAnimation.current?.beginElement();
      headAnimation.current?.beginElement();
    });
    return () => cancelAnimationFrame(frame);
  }, [length, mode, reducedMotion]);
  const color = colorProp || arrow.color;
  if (mode === 'erase') return (
    <g pointerEvents="none">
      <g className="animate-erase"><ArrowShape arrow={arrow} color={color} hit={false} /></g>
      <ArrowSparkles arrow={arrow} mode={mode} color={color} />
    </g>
  );
  const { dc, dr } = DIRS[arrow.dir];
  const travel = length + Math.hypot(dx, dy);
  const route = `${g.d} L ${g.head[0] + dc * travel} ${g.head[1] + dr * travel}`;
  if (reducedMotion) return (
    <g pointerEvents="none">
      <path ref={pathRef} d={g.d} fill="none" stroke="none" />
      {length > 0 && (
        <g transform={`translate(${dc * travel} ${dr * travel})`}>
          <ArrowShape arrow={arrow} color={color} hit={false} />
        </g>
      )}
      <ArrowSparkles arrow={arrow} mode={mode} color={color} />
    </g>
  );
  return (
    <g pointerEvents="none">
      <path ref={pathRef} d={g.d} fill="none" stroke="none" />
      {length > 0 && <>
        <path className="exit-arrow-path" d={route} fill="none" stroke={color} strokeWidth={CELL * 0.21}
          strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${length} ${travel + length + 10}`}>
          <animate ref={bodyAnimation} begin="indefinite" attributeName="stroke-dashoffset" from="0" to={-travel} dur={`${ESCAPE_MS}ms`} fill="freeze" calcMode="spline" keyTimes="0;1" keySplines="0.2 0.1 0.65 1" />
        </path>
        <g>
          <animateTransform ref={headAnimation} begin="indefinite" attributeName="transform" type="translate" from="0 0"
            to={`${dc * travel} ${dr * travel}`} dur={`${ESCAPE_MS}ms`} fill="freeze" calcMode="spline" keyTimes="0;1" keySplines="0.2 0.1 0.65 1" />
          <polygon points={g.headPoints} fill={color} stroke={color} strokeWidth="1.6" strokeLinejoin="round" />
        </g>
      </>}
      <ArrowSparkles arrow={arrow} mode={mode} color={color} />
    </g>
  );
}

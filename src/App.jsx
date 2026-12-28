import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { generateLevel, LEVELS, endlessConfig, buildOccupied, checkRay, findFreeArrows, rayCells, DIRS } from './game/generator.js';
import { audio } from './game/audio.js';

const CELL = 46;
const SAVE_KEY = 'arrow-escape-save-v1';

// ---------- Icons ----------
const ICONS = {
  soundOn: (<><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" /><path d="M15.54 8.46a5 5 0 0 1 0 7.07" /><path d="M19.07 4.93a10 10 0 0 1 0 14.14" /></>),
  soundOff: (<><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" /><line x1="23" y1="9" x2="17" y2="15" /><line x1="17" y1="9" x2="23" y2="15" /></>),
  restart: (<><polyline points="1 4 1 10 7 10" /><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" /></>),
  fit: (<><path d="M8 3H5a2 2 0 0 0-2 2v3" /><path d="M21 8V5a2 2 0 0 0-2-2h-3" /><path d="M3 16v3a2 2 0 0 0 2 2h3" /><path d="M16 21h3a2 2 0 0 0 2-2v-3" /></>),
  zoomIn: (<><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /><line x1="11" y1="8" x2="11" y2="14" /><line x1="8" y1="11" x2="14" y2="11" /></>),
  zoomOut: (<><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /><line x1="8" y1="11" x2="14" y2="11" /></>),
  back: (<><line x1="19" y1="12" x2="5" y2="12" /><polyline points="12 19 5 12 12 5" /></>),
  play: (<polygon points="6 3 20 12 6 21 6 3" fill="currentColor" stroke="none" />),
  lock: (<><rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></>),
  star: (<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26" />),
  home: (<><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><polyline points="9 22 9 12 15 12 15 22" /></>),
  bulb: (<><path d="M9 18h6" /><path d="M10 22h4" /><path d="M12 2a7 7 0 0 0-4.6 12.3c.6.5 1.1 1.2 1.3 2l.1.7h6.4l.1-.7c.2-.8.7-1.5 1.3-2A7 7 0 0 0 12 2z" /></>),
  eraser: (<><path d="M20 20H8.5L3 14.5a2 2 0 0 1 0-2.8l8-8a2 2 0 0 1 2.8 0l5.2 5.2a2 2 0 0 1 0 2.8L13 17.5" /><path d="M7 21h13" /></>),
  wand: (<><polygon points="12 2 14.6 8.2 21.2 8.6 16.1 12.9 17.8 19.4 12 15.8 6.2 19.4 7.9 12.9 2.8 8.6 9.4 8.2" /><path d="M9 21l1.2-3.2" /></>),
  ruler: (<><path d="M3 21h18L3 3z" /><path d="M7.5 21L21 7.5" /><path d="M10 21l3-3M13.5 21l3-3" /></>),
  check: (<polyline points="20 6 9 17 4 12" />),
  x: (<><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></>),
  trophy: (<><path d="M8 21h8" /><path d="M12 17v4" /><path d="M7 4h10v6a5 5 0 0 1-10 0V4z" /><path d="M7 6H4a2 2 0 0 0 0 4h3" /><path d="M17 6h3a2 2 0 0 1 0 4h-3" /></>),
  arrowRight: (<><line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" /></>),
  gift: (<><polyline points="20 12 20 22 4 22 4 12" /><rect x="2" y="7" width="20" height="5" /><line x1="12" y1="22" x2="12" y2="7" /><path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z" /><path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z" /></>),
};
function Icon({ name, className = 'w-5 h-5' }) {
  return (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>{ICONS[name]}</svg>);
}
function HeartIcon({ filled, className = 'w-6 h-6' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill={filled ? '#ef4444' : '#e2e8f0'} stroke={filled ? '#dc2626' : '#cbd5e1'} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
    </svg>
  );
}

// ---------- Save / persistence ----------
function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) return { unlocked: 0, stars: {}, powerups: { hint: 5, eraser: 3, wand: 3 }, sound: true, endlessBest: 0, ...JSON.parse(raw) };
  } catch { /* ignore */ }
  return { unlocked: 0, stars: {}, powerups: { hint: 5, eraser: 3, wand: 3 }, sound: true, endlessBest: 0 };
}

// ---------- SVG helpers ----------
function smoothPath(pts) {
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
function arrowGeometry(arrow) {
  const pts = arrow.cells.map(([r, c]) => [(c + 0.5) * CELL, (r + 0.5) * CELL]);
  const head = pts[pts.length - 1];
  // Stop rounding before the head: a short straight neck gives a clean,
  // centered join between the slender shaft and the arrowhead.
  const neck = [head[0] - DIRS[arrow.dir].dc * CELL * 0.28,
    head[1] - DIRS[arrow.dir].dr * CELL * 0.28];
  const d = `${smoothPath([...pts.slice(0, -1), neck])} L ${head[0]} ${head[1]}`;
  const { dr, dc } = DIRS[arrow.dir];
  const vx = dc, vy = dr; // in xy: x=col, y=row
  const tip = [head[0] + vx * CELL * 0.40, head[1] + vy * CELL * 0.40];
  const base = [head[0] - vx * CELL * 0.04, head[1] - vy * CELL * 0.04];
  const px = -vy, py = vx;
  const w = CELL * 0.145;
  const p1 = [base[0] + px * w, base[1] + py * w];
  const p2 = [base[0] - px * w, base[1] - py * w];
  return { pts, d, head, tip, headPoints: `${tip[0]},${tip[1]} ${p1[0]},${p1[1]} ${p2[0]},${p2[1]}` };
}

// Thin colorful arrows — the visible
// stroke is slim, but the invisible hit path stays fat for easy tapping.
function ArrowShape({ arrow, color, onClick, className, hit = true }) {
  const g = arrowGeometry(arrow);
  return (
    <g className={className}>
      <path d={g.d} fill="none" stroke={color} strokeWidth={CELL * 0.115} strokeLinecap="round" strokeLinejoin="round" />
      <polygon points={g.headPoints} fill={color} stroke={color} strokeWidth="0.6" strokeLinejoin="round" />
      {hit && <path d={g.d} fill="none" stroke="transparent" strokeWidth={CELL * 0.95} strokeLinecap="round" strokeLinejoin="round" onClick={onClick} style={{ cursor: 'pointer' }} />}
    </g>
  );
}

// A moving window along the original curved route makes the tail follow
// every bend; only the head continues straight into the escape ray.
const ESCAPE_MS = 1100;
function ExitingArrow({ arrow, dx, dy, mode }) {
  const bodyAnimation = useRef(null);
  const headAnimation = useRef(null);
  const pathRef = useRef(null);
  const [length, setLength] = useState(0);
  const g = useMemo(() => arrowGeometry(arrow), [arrow]);
  useEffect(() => {
    if (pathRef.current) setLength(pathRef.current.getTotalLength());
  }, [g.d]);
  useEffect(() => {
    if (!length || mode === 'erase') return;
    // Explicitly start newly inserted SMIL nodes. Otherwise some browsers
    // resolve their default begin against the SVG document's old timeline.
    const frame = requestAnimationFrame(() => {
      bodyAnimation.current?.beginElement();
      headAnimation.current?.beginElement();
    });
    return () => cancelAnimationFrame(frame);
  }, [length, mode]);
  const color = arrow.color;
  if (mode === 'erase') return <g className="animate-erase"><ArrowShape arrow={arrow} color={color} hit={false} /></g>;
  const { dc, dr } = DIRS[arrow.dir];
  const travel = length + Math.hypot(dx, dy);
  const route = `${g.d} L ${g.head[0] + dc * travel} ${g.head[1] + dr * travel}`;
  return (
    <g pointerEvents="none">
      <path ref={pathRef} d={g.d} fill="none" stroke="none" />
      {length > 0 && <>
        <path d={route} fill="none" stroke={color} strokeWidth={CELL * 0.115}
          strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${length} ${travel + length + 10}`}>
          <animate ref={bodyAnimation} begin="indefinite" attributeName="stroke-dashoffset" from="0" to={-travel} dur={`${ESCAPE_MS}ms`} fill="freeze" calcMode="spline" keyTimes="0;1" keySplines="0.2 0.1 0.65 1" />
        </path>
        <g>
          <animateTransform ref={headAnimation} begin="indefinite" attributeName="transform" type="translate" from="0 0"
            to={`${dc * travel} ${dr * travel}`} dur={`${ESCAPE_MS}ms`} fill="freeze" calcMode="spline" keyTimes="0;1" keySplines="0.2 0.1 0.65 1" />
          <polygon points={g.headPoints} fill={color} stroke={color} strokeWidth="0.6" strokeLinejoin="round" />
        </g>
      </>}
    </g>
  );
}

// ---------- Cute animals for Rescue mode ----------
function Sheep({ cx, cy, s, happy }) {
  return (
    <g transform={`translate(${cx},${cy}) scale(${s / 110})`}><g className={happy ? 'animate-happy' : 'animate-bob'}>
      <rect x="-22" y="22" width="8" height="16" rx="4" fill="#475569" /><rect x="14" y="22" width="8" height="16" rx="4" fill="#475569" />
      <circle cx="-24" cy="-14" r="19" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" /><circle cx="0" cy="-22" r="22" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" />
      <circle cx="24" cy="-14" r="19" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" /><circle cx="-16" cy="4" r="17" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" />
      <circle cx="16" cy="4" r="17" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" /><circle cx="0" cy="-2" r="23" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" />
      <ellipse cx="0" cy="10" rx="15" ry="12" fill="#334155" />
      <ellipse cx="-16" cy="2" rx="7" ry="5" fill="#334155" transform="rotate(-30 -16 2)" /><ellipse cx="16" cy="2" rx="7" ry="5" fill="#334155" transform="rotate(30 16 2)" />
      <circle cx="-6" cy="8" r="3.2" fill="#fff" /><circle cx="6" cy="8" r="3.2" fill="#fff" /><circle cx="-6" cy="8.5" r="1.6" fill="#0f172a" /><circle cx="6" cy="8.5" r="1.6" fill="#0f172a" />
      <path d="M-4 15 Q0 18 4 15" stroke="#fff" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      <circle cx="-11" cy="13" r="3" fill="#fda4af" opacity="0.8" /><circle cx="11" cy="13" r="3" fill="#fda4af" opacity="0.8" />
      {happy && (<g fill="#ef4444"><path className="animate-heart-rise" d="M-30 -34 c-3-4-9-1-9 3 0 3 4 5 9 8 5-3 9-5 9-8 0-4-6-7-9-3z" /><path className="animate-heart-rise" style={{ animationDelay: '.4s' }} d="M26 -40 c-3-4-9-1-9 3 0 3 4 5 9 8 5-3 9-5 9-8 0-4-6-7-9-3z" /></g>)}
    </g></g>
  );
}
function Penguin({ cx, cy, s, happy }) {
  return (
    <g transform={`translate(${cx},${cy}) scale(${s / 110})`}><g className={happy ? 'animate-happy' : 'animate-bob'}>
      <ellipse cx="-27" cy="6" rx="8" ry="18" fill="#1e3a5f" transform="rotate(18 -27 6)" /><ellipse cx="27" cy="6" rx="8" ry="18" fill="#1e3a5f" transform="rotate(-18 27 6)" />
      <ellipse cx="0" cy="4" rx="27" ry="34" fill="#1e3a5f" />
      <ellipse cx="0" cy="12" rx="17" ry="22" fill="#f8fafc" />
      <circle cx="-9" cy="-10" r="6" fill="#fff" /><circle cx="9" cy="-10" r="6" fill="#fff" /><circle cx="-9" cy="-9" r="3" fill="#0f172a" /><circle cx="9" cy="-9" r="3" fill="#0f172a" />
      <polygon points="-5,-2 5,-2 0,4" fill="#f59e0b" />
      <circle cx="-14" cy="0" r="4" fill="#fda4af" opacity="0.85" /><circle cx="14" cy="0" r="4" fill="#fda4af" opacity="0.85" />
      <ellipse cx="-11" cy="38" rx="9" ry="4.5" fill="#f59e0b" /><ellipse cx="11" cy="38" rx="9" ry="4.5" fill="#f59e0b" />
      {happy && (<g fill="#ef4444"><path className="animate-heart-rise" d="M-30 -38 c-3-4-9-1-9 3 0 3 4 5 9 8 5-3 9-5 9-8 0-4-6-7-9-3z" /><path className="animate-heart-rise" style={{ animationDelay: '.5s' }} d="M26 -44 c-3-4-9-1-9 3 0 3 4 5 9 8 5-3 9-5 9-8 0-4-6-7-9-3z" /></g>)}
    </g></g>
  );
}

function Confetti() {
  const pieces = useMemo(() => {
    const colors = ['#ef4444', '#f59e0b', '#22c55e', '#3b82f6', '#8b5cf6', '#ec4899', '#06b6d4'];
    return Array.from({ length: 90 }, (_, i) => ({
      id: i, left: Math.random() * 100, delay: Math.random() * 1.2, dur: 2.4 + Math.random() * 1.8,
      color: colors[i % colors.length], w: 6 + Math.random() * 8, h: 8 + Math.random() * 10, round: Math.random() > 0.5,
    }));
  }, []);
  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-[60]">
      {pieces.map(p => (
        <div key={p.id} className="confetti-piece absolute top-0" style={{ left: `${p.left}%`, width: p.w, height: p.h, background: p.color, borderRadius: p.round ? '50%' : '2px', animationDelay: `${p.delay}s`, animationDuration: `${p.dur}s` }} />
      ))}
    </div>
  );
}

// ---------- Main App ----------
export default function App() {
  const [save, setSave] = useState(loadSave);
  const [screen, setScreen] = useState('menu'); // menu | game
  const [mode, setMode] = useState('levels'); // levels | endless
  const [levelIndex, setLevelIndex] = useState(0);
  const [endlessN, setEndlessN] = useState(1);
  const [levelCfg, setLevelCfg] = useState(LEVELS[0]);
  const [levelData, setLevelData] = useState(null);
  const [arrows, setArrows] = useState([]);
  const [totalArrows, setTotalArrows] = useState(0);
  const [hearts, setHearts] = useState(3);
  const [score, setScore] = useState(0);
  const [exiting, setExiting] = useState([]);
  const [flashId, setFlashId] = useState(null);
  const [shakeId, setShakeId] = useState(null);
  const [collision, setCollision] = useState(null);
  const [hintId, setHintId] = useState(null);
  const [eraserMode, setEraserMode] = useState(false);
  const [showGuides, setShowGuides] = useState(false);
  const [modal, setModal] = useState(null); // hearts | complete
  const [confetti, setConfetti] = useState(false);
  const [revived, setRevived] = useState(false);
  const [toast, setToast] = useState(null);
  const [floating, setFloating] = useState([]);
  const [view, setView] = useState({ scale: 1, tx: 0, ty: 0 });
  const [containerSize, setContainerSize] = useState({ w: 0, h: 0 });
  const [runId, setRunId] = useState(0);

  const boardRef = useRef(null);
  const viewRef = useRef(view); viewRef.current = view;
  const arrowsRef = useRef(arrows); arrowsRef.current = arrows;
  const heartsRef = useRef(hearts); heartsRef.current = hearts;
  const pointersRef = useRef(new Map());
  const dragRef = useRef({ moved: false, lastX: 0, lastY: 0, pinchDist: 0, pinchMid: null });
  const suppressClickRef = useRef(false);
  const fittedRef = useRef(null);
  const toastTimer = useRef(null);
  const hintTimer = useRef(null);
  const winScheduledRef = useRef(false);

  const size = levelData?.size || 6;
  const boardPx = size * CELL;
  const cleared = totalArrows - arrows.length;
  const progress = totalArrows ? cleared / totalArrows : 0;

  // Persistence
  useEffect(() => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* ignore */ } }, [save]);
  useEffect(() => { audio.enabled = save.sound; }, [save.sound]);

  // Measure board container
  useEffect(() => {
    if (!boardRef.current) return;
    const ro = new ResizeObserver(entries => {
      const r = entries[0].contentRect;
      setContainerSize({ w: r.width, h: r.height });
    });
    ro.observe(boardRef.current);
    return () => ro.disconnect();
  }, [screen]);

  const fitViewFor = useCallback((w, h, bp) => {
    if (!w || !h || !bp) return null;
    const s = Math.min(w / bp, h / bp) * 0.94;
    return { scale: s, tx: (w - bp * s) / 2, ty: (h - bp * s) / 2 };
  }, []);

  // Fit on new level
  useEffect(() => {
    if (screen !== 'game') return;
    if (fittedRef.current === runId) return;
    const fv = fitViewFor(containerSize.w, containerSize.h, boardPx);
    if (fv) { setView(fv); fittedRef.current = runId; }
  }, [containerSize, runId, screen, boardPx, fitViewFor]);

  // Wheel zoom (non-passive)
  useEffect(() => {
    const el = boardRef.current; if (!el) return;
    const handler = (e) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      zoomAt(e.clientX - rect.left, e.clientY - rect.top, e.deltaY < 0 ? 1.12 : 0.89);
    };
    el.addEventListener('wheel', handler, { passive: false });
    return () => el.removeEventListener('wheel', handler);
  }, [screen, containerSize, boardPx]);

  function zoomAt(px, py, factor) {
    const v = viewRef.current;
    const fit = fitViewFor(containerSize.w, containerSize.h, boardPx);
    const fitS = fit ? fit.scale : 1;
    const minS = fitS * 0.5, maxS = Math.max(fitS * 6, 2.5);
    const s2 = Math.min(maxS, Math.max(minS, v.scale * factor));
    const bx = (px - v.tx) / v.scale, by = (py - v.ty) / v.scale;
    setView({ scale: s2, tx: px - bx * s2, ty: py - by * s2 });
  }
  function fitScreen() { const fv = fitViewFor(containerSize.w, containerSize.h, boardPx); if (fv) { setView(fv); audio.click(); } }
  function zoomCenter(f) { zoomAt(containerSize.w / 2, containerSize.h / 2, f); }

  function showToast(text) {
    setToast({ text, id: Date.now() });
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 1700);
  }

  // ---------- Level lifecycle ----------
  const startWithCfg = useCallback((cfg, idx, m, eN) => {
    const lvl = generateLevel(cfg);
    setLevelCfg(cfg); setLevelData(lvl); setLevelIndex(idx); setMode(m); setEndlessN(eN || 1);
    setArrows(lvl.arrows); setTotalArrows(lvl.arrows.length);
    setHearts(3); heartsRef.current = 3;
    setScore(0); setExiting([]); setModal(null); setConfetti(false); setRevived(false);
    setEraserMode(false); setHintId(null); setCollision(null); setFlashId(null); setShakeId(null); setFloating([]);
    winScheduledRef.current = false;
    fittedRef.current = null;
    setRunId(r => r + 1);
    setScreen('game');
    audio.click();
  }, []);

  function startLevel(idx) { startWithCfg(LEVELS[idx], idx, 'levels', 1); }
  function startEndless(n) { startWithCfg(endlessConfig(n), 0, 'endless', n); }
  function restartLevel() { startWithCfg(levelCfg, levelIndex, mode, endlessN); showToast('Level restarted'); }

  function handleWin() {
    if (arrowsRef.current.length !== 0) return; // stale timer from a previous level attempt
    if (winScheduledRef.current && modal === 'complete') return;
    winScheduledRef.current = true;
    audio.win(); setConfetti(true);
    const starsEarned = Math.max(1, heartsRef.current);
    setSave(prev => {
      if (mode === 'levels') {
        const stars = { ...prev.stars, [levelIndex]: Math.max(prev.stars[levelIndex] || 0, starsEarned) };
        const unlocked = Math.min(LEVELS.length - 1, Math.max(prev.unlocked, levelIndex + 1));
        return { ...prev, stars, unlocked };
      }
      return { ...prev, endlessBest: Math.max(prev.endlessBest, endlessN) };
    });
    setModal('complete');
  }

  function removeArrowById(id, animMode = 'slide') {
    const arrow = arrowsRef.current.find(a => a.id === id);
    if (!arrow) return;
    const remaining = arrowsRef.current.filter(a => a.id !== id);
    arrowsRef.current = remaining; setArrows(remaining);
    let dx = 0, dy = 0;
    if (animMode === 'slide') {
      const head = arrow.cells[arrow.cells.length - 1];
      const steps = rayCells(head, arrow.dir, size).length;
      const dist = (steps + 2) * CELL;
      dx = DIRS[arrow.dir].dc * dist; dy = DIRS[arrow.dir].dr * dist;
      audio.whoosh();
    } else { audio.erase(); }
    const exitKey = `${id}-${Date.now()}-${Math.random()}`;
    setExiting(prev => [...prev, { arrow, dx, dy, mode: animMode, key: exitKey }]);
    setTimeout(() => setExiting(prev => prev.filter(e => e.key !== exitKey)), animMode === 'erase' ? 620 : ESCAPE_MS + 120);
    const gained = 100 + arrow.cells.length * 10;
    setScore(s => s + gained);
    const head = arrow.cells[arrow.cells.length - 1];
    const fid = Date.now() + Math.random();
    setFloating(prev => [...prev, { id: fid, x: (head[1] + 0.5) * CELL, y: (head[0] + 0.5) * CELL, text: `+${gained}` }]);
    setTimeout(() => setFloating(prev => prev.filter(f => f.id !== fid)), 900);
    if (remaining.length === 0) setTimeout(handleWin, animMode === 'erase' ? 620 : ESCAPE_MS + 150);
  }

  function onArrowClick(arrow) {
    if (suppressClickRef.current || modal) return;
    if (eraserMode) {
      setEraserMode(false);
      removeArrowById(arrow.id, 'erase');
      showToast('Erased!');
      return;
    }
    const occ = buildOccupied(arrowsRef.current, size);
    const { free, blocker } = checkRay(arrow, occ, size);
    if (free) { removeArrowById(arrow.id, 'slide'); return; }
    // Blocked
    audio.error();
    setFlashId(arrow.id); setShakeId(arrow.id);
    if (blocker) setCollision({ r: blocker.r, c: blocker.c, key: Date.now() });
    setTimeout(() => { setFlashId(null); setShakeId(null); }, 500);
    setTimeout(() => setCollision(null), 720);
    const nh = heartsRef.current - 1;
    heartsRef.current = nh; setHearts(nh);
    showToast('Wrong Click! −1 ❤️');
    if (nh <= 0) setTimeout(() => { setModal('hearts'); audio.lose(); }, 720);
  }

  // ---------- Power-ups ----------
  function useHint() {
    if (modal) return;
    if (save.powerups.hint <= 0) { showToast('Out of Hints! Get free ones in the menu 🎁'); return; }
    const free = findFreeArrows(arrowsRef.current, size);
    if (!free.length) { showToast('No free arrow — try Eraser!'); return; }
    const pick = free[0];
    setSave(prev => ({ ...prev, powerups: { ...prev.powerups, hint: prev.powerups.hint - 1 } }));
    setHintId(pick.id); audio.hint();
    // Pan to the hinted arrow
    const head = pick.cells[pick.cells.length - 1];
    const cx = (head[1] + 0.5) * CELL, cy = (head[0] + 0.5) * CELL;
    const { w, h } = containerSize;
    if (w && h) {
      const fit = fitViewFor(w, h, boardPx);
      const s = Math.max(viewRef.current.scale, (fit ? fit.scale : 1) * 1.5);
      setView({ scale: s, tx: w / 2 - cx * s, ty: h / 2 - cy * s });
    }
    if (hintTimer.current) clearTimeout(hintTimer.current);
    hintTimer.current = setTimeout(() => setHintId(null), 3400);
  }
  function toggleEraser() {
    if (modal) return;
    if (eraserMode) { setEraserMode(false); setSave(prev => ({ ...prev, powerups: { ...prev.powerups, eraser: prev.powerups.eraser + 1 } })); showToast('Eraser cancelled'); return; }
    if (save.powerups.eraser <= 0) { showToast('Out of Erasers! Get free ones in the menu 🎁'); return; }
    setSave(prev => ({ ...prev, powerups: { ...prev.powerups, eraser: prev.powerups.eraser - 1 } }));
    setEraserMode(true); audio.click(); showToast('Eraser ready — tap any arrow!');
  }
  function useWand() {
    if (modal) return;
    if (save.powerups.wand <= 0) { showToast('Out of Wands! Get free ones in the menu 🎁'); return; }
    const picks = []; let rem = [...arrowsRef.current];
    for (let i = 0; i < 3; i++) {
      const free = findFreeArrows(rem, size);
      if (!free.length) break;
      picks.push(free[0]); rem = rem.filter(a => a.id !== free[0].id);
    }
    if (!picks.length) { showToast('No free arrows for the Wand'); return; }
    setSave(prev => ({ ...prev, powerups: { ...prev.powerups, wand: prev.powerups.wand - 1 } }));
    audio.wand();
    picks.forEach((a, i) => setTimeout(() => removeArrowById(a.id, 'slide'), i * 430));
  }
  function toggleGuides() { setShowGuides(v => !v); audio.click(); }

  function revive() {
    if (revived) return;
    setRevived(true); heartsRef.current = 2; setHearts(2);
    setModal(null); audio.heart(); showToast('Revived with 2 hearts! ❤️');
  }
  function nextLevel() {
    audio.click();
    if (mode === 'endless') { startEndless(endlessN + 1); return; }
    if (levelIndex < LEVELS.length - 1) startLevel(levelIndex + 1);
    else setScreen('menu');
  }

  // ---------- Pointer: pan + pinch ----------
  function onPointerDown(e) {
    // NOTE: do NOT setPointerCapture here — capturing to the container would
    // retarget the click event away from arrow paths and break tapping.
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    dragRef.current.moved = false; dragRef.current.lastX = e.clientX; dragRef.current.lastY = e.clientY;
    if (pointersRef.current.size === 2) {
      const pts = [...pointersRef.current.values()];
      dragRef.current.pinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      dragRef.current.pinchMid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
      dragRef.current.moved = true;
    }
  }
  function onPointerMove(e) {
    if (!pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const rect = boardRef.current?.getBoundingClientRect();
    if (pointersRef.current.size === 1) {
      const dx = e.clientX - dragRef.current.lastX, dy = e.clientY - dragRef.current.lastY;
      if (Math.abs(dx) + Math.abs(dy) > 2) dragRef.current.moved = true;
      if (dragRef.current.moved) setView(v => ({ ...v, tx: v.tx + dx, ty: v.ty + dy }));
      dragRef.current.lastX = e.clientX; dragRef.current.lastY = e.clientY;
    } else if (pointersRef.current.size === 2 && rect) {
      const pts = [...pointersRef.current.values()];
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const mid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
      const prevMid = dragRef.current.pinchMid;
      if (dragRef.current.pinchDist > 0 && prevMid) {
        const px = mid.x - rect.left, py = mid.y - rect.top;
        zoomAt(px, py, dist / dragRef.current.pinchDist);
        setView(v => ({ ...v, tx: v.tx + (mid.x - prevMid.x), ty: v.ty + (mid.y - prevMid.y) }));
      }
      dragRef.current.pinchDist = dist; dragRef.current.pinchMid = mid;
    }
  }
  function onPointerUp(e) {
    pointersRef.current.delete(e.pointerId);
    if (dragRef.current.moved) {
      suppressClickRef.current = true;
      setTimeout(() => { suppressClickRef.current = false; }, 150);
    }
    if (pointersRef.current.size === 0) dragRef.current.pinchDist = 0;
  }

  // ---------- Render helpers ----------
  const activeCells = levelData?.activeCells || [];
  const cage = levelData?.cage || null;
  const animal = levelCfg.animal || null;
  const isComplete = arrows.length === 0 && totalArrows > 0;

  // ================= MENU SCREEN =================
  if (screen === 'menu') {
    const continueIdx = Math.min(save.unlocked, LEVELS.length - 1);
    return (
      <div className="h-[100dvh] flex flex-col overflow-hidden bg-gradient-to-b from-blue-600 via-blue-500 to-cyan-400">
        <div className="flex-1 min-h-0 w-full max-w-md mx-auto px-3 pt-4 pb-3 flex flex-col gap-3 overflow-y-auto no-scrollbar">
          <div className="text-center text-white">
            <h1 className="text-3xl font-black drop-shadow-sm tracking-tight">Arrow Escape</h1>
            <p className="text-blue-100 text-xs font-bold mt-1">Untangle the maze · free every arrow</p>
          </div>

          <div className="bg-white rounded-3xl shadow-xl p-4 flex flex-col gap-3">
            <button onClick={() => startLevel(continueIdx)} className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-extrabold text-lg py-3.5 rounded-2xl shadow-lg active:scale-[.98] transition flex items-center justify-center gap-2">
              <Icon name="play" className="w-5 h-5" /> Play — Level {continueIdx + 1}
            </button>
            <button onClick={() => startEndless(1)} className="w-full bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-extrabold text-lg py-3.5 rounded-2xl shadow-lg active:scale-[.98] transition flex items-center justify-center gap-2">
              <Icon name="wand" className="w-5 h-5" /> Endless Mode {save.endlessBest > 0 && <span className="text-sm font-bold bg-white/25 px-2 py-0.5 rounded-full">Best {save.endlessBest}</span>}
            </button>
            <div className="grid grid-cols-3 gap-2 text-center text-xs font-bold text-slate-600">
              <div className="bg-blue-50 rounded-xl py-2"><Icon name="bulb" className="w-5 h-5 mx-auto text-amber-500" />Hint ×{save.powerups.hint}</div>
              <div className="bg-blue-50 rounded-xl py-2"><Icon name="eraser" className="w-5 h-5 mx-auto text-pink-500" />Eraser ×{save.powerups.eraser}</div>
              <div className="bg-blue-50 rounded-xl py-2"><Icon name="wand" className="w-5 h-5 mx-auto text-violet-500" />Wand ×{save.powerups.wand}</div>
            </div>
          </div>

          <div className="bg-white rounded-3xl shadow-xl p-4 min-h-0">
            <h2 className="font-extrabold text-slate-800 mb-3 flex items-center gap-2"><Icon name="star" className="w-5 h-5 text-amber-500" /> Levels</h2>
            <div className="grid grid-cols-10 gap-1.5">
              {LEVELS.map((L, i) => {
                const locked = i > save.unlocked;
                const stars = save.stars[i] || 0;
                return (
                  <button key={i} disabled={locked} onClick={() => startLevel(i)}
                    className={`relative aspect-square rounded-lg font-extrabold flex flex-col items-center justify-center transition active:scale-90 ${locked ? 'bg-slate-100 text-slate-300' : i === continueIdx ? 'bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-md ring-2 ring-amber-200' : 'bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-sm'}`}>
                    {locked ? <Icon name="lock" className="w-3.5 h-3.5" /> : (<><span className="text-[11px] leading-none">{i + 1}</span><span className="flex mt-0.5">{[1, 2, 3].map(st => <span key={st} className={st <= stars ? 'text-amber-300 text-[7px]' : 'text-white/30 text-[7px]'}>★</span>)}</span></>)}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-white/15 backdrop-blur rounded-3xl p-4 text-white text-sm font-semibold flex flex-col gap-2">
            <p>👆 Tap an arrow whose path ahead is clear to slide it out.</p>
            <p>❌ Blocked arrows cost a heart — you have 3 per level.</p>
            <p>🔍 Pinch / scroll to zoom, drag to pan. Use Hint, Eraser &amp; Wand wisely!</p>
          </div>

          <div className="flex gap-2 pb-[max(0.25rem,env(safe-area-inset-bottom))]">
            <button onClick={() => { setSave(p => ({ ...p, sound: !p.sound })); }} className="flex-1 bg-white/20 text-white font-bold py-2.5 rounded-2xl flex items-center justify-center gap-2 active:scale-95 transition">
              <Icon name={save.sound ? 'soundOn' : 'soundOff'} className="w-5 h-5" /> Sound {save.sound ? 'On' : 'Off'}
            </button>
            <button onClick={() => { if (window.confirm('Reset all progress?')) { const fresh = { unlocked: 0, stars: {}, powerups: { hint: 5, eraser: 3, wand: 3 }, sound: save.sound, endlessBest: 0 }; setSave(fresh); localStorage.setItem(SAVE_KEY, JSON.stringify(fresh)); } }} className="flex-1 bg-white/20 text-white font-bold py-2.5 rounded-2xl flex items-center justify-center gap-2 active:scale-95 transition">
              <Icon name="restart" className="w-5 h-5" /> Reset
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ================= GAME SCREEN =================
  return (
    <div className="h-[100dvh] flex flex-col overflow-hidden bg-white select-none">
      {/* HUD */}
      <header className="shrink-0 bg-white/95 backdrop-blur border-b border-slate-100 px-3 py-2 flex items-center gap-2 z-20">
        <button onClick={() => { audio.click(); setScreen('menu'); }} className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center active:scale-90 transition" aria-label="Menu"><Icon name="back" className="w-5 h-5" /></button>
        <div className="bg-slate-500 text-white font-extrabold px-4 py-1.5 rounded-xl text-sm shadow-sm whitespace-nowrap tracking-wide">
          {mode === 'endless' ? `Endless ${endlessN}` : `Level ${levelIndex + 1}`}
        </div>
        <div className="flex items-center gap-0.5 ml-1" aria-label={`${hearts} hearts`}>
          {[0, 1, 2].map(i => <span key={i} className={i < hearts ? '' : 'animate-heart-lose'}><HeartIcon filled={i < hearts} className="w-6 h-6" /></span>)}
        </div>
        <div className="ml-auto flex items-center gap-1.5">
          <div className="flex items-center gap-1 bg-amber-50 text-amber-700 font-extrabold px-2 py-1 rounded-lg text-xs">★ {score}</div>
          <button onClick={() => setSave(p => ({ ...p, sound: !p.sound }))} className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center active:scale-90 transition" aria-label="Sound"><Icon name={save.sound ? 'soundOn' : 'soundOff'} className="w-5 h-5" /></button>
          <button onClick={restartLevel} className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center active:scale-90 transition" aria-label="Restart"><Icon name="restart" className="w-5 h-5" /></button>
          <button onClick={fitScreen} className="hidden sm:flex w-9 h-9 rounded-xl bg-slate-100 text-slate-700 items-center justify-center active:scale-90 transition" aria-label="Fit to screen"><Icon name="fit" className="w-5 h-5" /></button>
        </div>
      </header>

      {/* Progress */}
      <div className="shrink-0 px-3 pt-2 bg-white z-10">
        <div className="flex items-center gap-2">
          <span className="text-xs font-extrabold text-slate-500 whitespace-nowrap">{cleared}/{totalArrows} arrows</span>
          <div className="flex-1 h-2.5 bg-slate-100 rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-emerald-400 to-green-500 rounded-full transition-all duration-500" style={{ width: `${progress * 100}%` }} />
          </div>
          <span className="text-[11px] font-extrabold text-slate-400 whitespace-nowrap max-w-[38vw] truncate">{levelCfg.label}</span>
        </div>
        {eraserMode && <div className="mt-2 text-center text-xs font-extrabold text-pink-600 bg-pink-50 rounded-lg py-1 animate-pulse">🧽 Eraser active — tap ANY arrow to remove it</div>}
      </div>

      {/* Board */}
      <div ref={boardRef} className={`relative flex-1 overflow-hidden dot-bg touch-none ${eraserMode ? 'cursor-crosshair' : ''}`}
        onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}>
        <div className="absolute left-0 top-0" style={{ width: boardPx, height: boardPx, transform: `translate(${view.tx}px, ${view.ty}px) scale(${view.scale})`, transformOrigin: '0 0' }}>
          <svg width={boardPx} height={boardPx} viewBox={`0 0 ${boardPx} ${boardPx}`} className="block overflow-visible">
            {/* Dot grid (active cells only — reveals the shape) */}
            {activeCells.map(([r, c]) => <circle key={`${r}-${c}`} cx={(c + 0.5) * CELL} cy={(r + 0.5) * CELL} r="1.6" fill="#e2e8f0" />)}
            {/* Optional grid lines (Ruler mode) */}
            {showGuides && (
              <g stroke="#e2e8f0" strokeWidth="1">
                {Array.from({ length: size + 1 }, (_, i) => <line key={`v${i}`} x1={i * CELL} y1="0" x2={i * CELL} y2={boardPx} />)}
                {Array.from({ length: size + 1 }, (_, i) => <line key={`h${i}`} x1="0" y1={i * CELL} x2={boardPx} y2={i * CELL} />)}
              </g>
            )}
            {/* Sightlines (Ruler mode) */}
            {showGuides && arrows.map(a => {
              const head = a.cells[a.cells.length - 1];
              const steps = rayCells(head, a.dir, size).length;
              const { dr, dc } = DIRS[a.dir];
              const x2 = (head[1] + 0.5) * CELL + dc * (steps + 0.4) * CELL;
              const y2 = (head[0] + 0.5) * CELL + dr * (steps + 0.4) * CELL;
              return <line key={`g${a.id}`} x1={(head[1] + 0.5) * CELL} y1={(head[0] + 0.5) * CELL} x2={x2} y2={y2} stroke={a.color} strokeWidth="1.8" strokeDasharray="5 6" opacity="0.3" pointerEvents="none" />;
            })}
            {/* Rescue cage + animal */}
            {cage && (() => {
              const x = cage.c0 * CELL, y = cage.r0 * CELL, w = (cage.c1 - cage.c0 + 1) * CELL, h = (cage.r1 - cage.r0 + 1) * CELL;
              const bars = [];
              for (let bx = x + 12; bx < x + w - 4; bx += 13) bars.push(bx);
              return (
                <g style={{ opacity: isComplete ? 0.12 : 1, transition: 'opacity .6s' }}>
                  <rect x={x} y={y} width={w} height={h} rx="10" fill="rgba(255,255,255,0.45)" stroke="#64748b" strokeWidth="4" />
                  {bars.map(bx => <line key={bx} x1={bx} y1={y + 4} x2={bx} y2={y + h - 4} stroke="#94a3b8" strokeWidth="3" />)}
                  {animal === 'sheep' ? <Sheep cx={x + w / 2} cy={y + h / 2} s={w * 0.82} happy={isComplete} /> : <Penguin cx={x + w / 2} cy={y + h / 2} s={w * 0.82} happy={isComplete} />}
                </g>
              );
            })()}
            {/* Arrows */}
            {arrows.map(a => {
              const isFlash = flashId === a.id;
              const isShake = shakeId === a.id;
              const isHint = hintId === a.id;
              const color = isFlash ? '#ef4444' : isHint ? '#22c55e' : a.color;
              const cls = `${isShake ? 'animate-shake' : ''} ${isHint ? 'animate-hint' : ''}`;
              return <ArrowShape key={a.id} arrow={a} color={color} className={cls} onClick={() => onArrowClick(a)} />;
            })}
            {/* Exiting arrows */}
            {exiting.map(e => <ExitingArrow key={e.key} arrow={e.arrow} dx={e.dx} dy={e.dy} mode={e.mode} />)}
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

        {/* Zoom controls */}
        <div className="absolute right-2 top-2 flex flex-col gap-1.5 z-10">
          <button onClick={() => zoomCenter(1.25)} className="w-9 h-9 rounded-xl bg-white shadow-md border border-slate-100 text-slate-700 flex items-center justify-center active:scale-90 transition" aria-label="Zoom in"><Icon name="zoomIn" className="w-5 h-5" /></button>
          <button onClick={() => zoomCenter(0.8)} className="w-9 h-9 rounded-xl bg-white shadow-md border border-slate-100 text-slate-700 flex items-center justify-center active:scale-90 transition" aria-label="Zoom out"><Icon name="zoomOut" className="w-5 h-5" /></button>
        </div>

        {/* Toast */}
        {toast && (
          <div key={toast.id} className="animate-toast absolute left-1/2 bottom-3 z-20 bg-slate-900 text-white font-extrabold text-sm px-4 py-2.5 rounded-2xl shadow-xl whitespace-nowrap">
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

      {/* Modals */}
      {confetti && <Confetti />}
      {modal === 'hearts' && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="animate-pop bg-white rounded-3xl shadow-2xl p-6 w-full max-w-xs text-center">
            <div className="flex justify-center gap-1 mb-2"><HeartIcon filled={false} className="w-10 h-10" /><HeartIcon filled={false} className="w-10 h-10" /><HeartIcon filled={false} className="w-10 h-10" /></div>
            <h2 className="text-2xl font-black text-slate-800">Out of Hearts</h2>
            <p className="text-slate-500 font-semibold mt-1 mb-5">Too many wrong clicks! The arrows are still tangled.</p>
            <div className="flex flex-col gap-2">
              <button onClick={revive} disabled={revived} className={`w-full font-extrabold py-3 rounded-2xl flex items-center justify-center gap-2 active:scale-[.98] transition ${revived ? 'bg-slate-100 text-slate-400' : 'bg-gradient-to-r from-pink-500 to-rose-500 text-white shadow-lg'}`}>
                <HeartIcon filled className="w-5 h-5" /> Revive (+2 Hearts) {revived && '(used)'}
              </button>
              <button onClick={restartLevel} className="w-full bg-blue-600 text-white font-extrabold py-3 rounded-2xl flex items-center justify-center gap-2 active:scale-[.98] transition shadow-lg"><Icon name="restart" className="w-5 h-5" /> Retry Level</button>
              <button onClick={() => { setModal(null); setScreen('menu'); }} className="w-full bg-slate-100 text-slate-700 font-extrabold py-3 rounded-2xl active:scale-[.98] transition">Menu</button>
            </div>
          </div>
        </div>
      )}
      {modal === 'complete' && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="animate-pop bg-white rounded-3xl shadow-2xl p-6 w-full max-w-xs text-center">
            <div className="w-16 h-16 mx-auto rounded-full bg-amber-100 flex items-center justify-center mb-2"><Icon name="trophy" className="w-9 h-9 text-amber-500" /></div>
            <h2 className="text-2xl font-black text-slate-800">{animal ? 'Animal Rescued! 🎉' : 'Level Complete!'}</h2>
            <div className="flex justify-center gap-1 my-2">
              {[1, 2, 3].map(s => <span key={s} className={`text-3xl ${s <= Math.max(1, hearts) ? 'text-amber-400' : 'text-slate-200'}`}>★</span>)}
            </div>
            <p className="text-slate-500 font-bold text-sm">Score: <span className="text-amber-600">{score}</span> · Hearts left: {hearts} ❤️</p>
            {animal && <p className="text-slate-500 font-semibold text-sm mt-1">The {animal} is free and happy!</p>}
            <div className="flex flex-col gap-2 mt-5">
              <button onClick={nextLevel} className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-extrabold py-3 rounded-2xl flex items-center justify-center gap-2 active:scale-[.98] transition shadow-lg">
                {mode === 'endless' ? `Next Endless (${endlessN + 1})` : levelIndex < LEVELS.length - 1 ? `Next Level (${levelIndex + 2})` : 'Finish'} <Icon name="arrowRight" className="w-5 h-5" />
              </button>
              <button onClick={() => { setModal(null); setScreen('menu'); }} className="w-full bg-slate-100 text-slate-700 font-extrabold py-3 rounded-2xl active:scale-[.98] transition">Menu</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function PowerButton({ label, icon, count, onClick, active, toggle }) {
  const disabled = !toggle && count === 0;
  return (
    <button onClick={onClick} className={`relative rounded-2xl py-2 flex flex-col items-center justify-center gap-0.5 font-extrabold text-white shadow-md active:scale-95 transition ${active ? 'bg-gradient-to-br from-amber-400 to-orange-500 ring-4 ring-amber-200' : disabled ? 'bg-slate-300' : 'bg-gradient-to-br from-blue-500 to-blue-700'}`}>
      <Icon name={icon} className="w-6 h-6" />
      <span className="text-[11px] leading-none">{label}</span>
      {count !== null && <span className="absolute -top-1.5 -right-1.5 bg-white text-blue-700 text-[11px] font-black min-w-[20px] h-5 px-1 rounded-full shadow flex items-center justify-center">{count}</span>}
      {toggle && active && <span className="absolute -top-1.5 -right-1.5 bg-emerald-500 text-white text-[11px] font-black w-5 h-5 rounded-full shadow flex items-center justify-center"><Icon name="check" className="w-3 h-3" /></span>}
    </button>
  );
}

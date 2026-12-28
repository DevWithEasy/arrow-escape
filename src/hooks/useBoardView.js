import { useCallback, useEffect, useRef, useState } from 'react';
import { audio } from '../game/audio.js';

const INITIAL_VIEW = { scale: 1, tx: 0, ty: 0 };
const INITIAL_DRAG = { moved: false, startX: 0, lastX: 0, startY: 0, lastY: 0, pinchDist: 0, pinchMid: null };

// Owns board measurement, fit/zoom state and pan/pinch gestures. Intermediate
// gestures update the DOM transform through refs; React commits once at the end.
export function useBoardView({ screen, runId, boardPx, modal, inputLockedRef, schedule }) {
  const [view, setView] = useState(INITIAL_VIEW);
  const [containerSize, setContainerSize] = useState({ w: 0, h: 0 });
  const boardRef = useRef(null);
  const boardTransformRef = useRef(null);
  const viewRef = useRef(view);
  const fittedRef = useRef(null);
  const pointersRef = useRef(new Map());
  const dragRef = useRef({ ...INITIAL_DRAG });
  const suppressClickRef = useRef(false);

  const fitViewFor = useCallback((w, h, bp) => {
    if (!w || !h || !bp) return null;
    const s = Math.min(w / bp, h / bp) * 0.94;
    return { scale: s, tx: (w - bp * s) / 2, ty: (h - bp * s) / 2 };
  }, []);

  const updateView = useCallback((updater, commit = true) => {
    const next = typeof updater === 'function' ? updater(viewRef.current) : updater;
    viewRef.current = next;
    if (boardTransformRef.current) {
      boardTransformRef.current.style.transform = `translate(${next.tx}px, ${next.ty}px) scale(${next.scale})`;
    }
    if (commit) setView(next);
  }, []);

  const resetGestures = useCallback(() => {
    pointersRef.current.clear();
    dragRef.current = { ...INITIAL_DRAG };
    suppressClickRef.current = false;
  }, []);
  const resetFit = useCallback(() => { fittedRef.current = null; }, []);

  useEffect(() => {
    if (!boardRef.current) return;
    const ro = new ResizeObserver(entries => {
      const r = entries[0].contentRect;
      setContainerSize({ w: r.width, h: r.height });
    });
    ro.observe(boardRef.current);
    return () => ro.disconnect();
  }, [screen]);

  useEffect(() => {
    if (screen !== 'game') return;
    const fitKey = `${runId}:${containerSize.w}:${containerSize.h}:${boardPx}`;
    if (fittedRef.current === fitKey) return;
    const fv = fitViewFor(containerSize.w, containerSize.h, boardPx);
    if (fv) { updateView(fv); fittedRef.current = fitKey; }
  }, [containerSize, runId, screen, boardPx, fitViewFor, updateView]);

  function zoomAt(px, py, factor, commit = true) {
    const v = viewRef.current;
    const fit = fitViewFor(containerSize.w, containerSize.h, boardPx);
    const fitS = fit ? fit.scale : 1;
    const minS = fitS * 0.5, maxS = Math.max(fitS * 6, 2.5);
    const s2 = Math.min(maxS, Math.max(minS, v.scale * factor));
    const bx = (px - v.tx) / v.scale, by = (py - v.ty) / v.scale;
    updateView({ scale: s2, tx: px - bx * s2, ty: py - by * s2 }, commit);
  }

  function fitScreen() {
    const fv = fitViewFor(containerSize.w, containerSize.h, boardPx);
    if (fv) {
      updateView(fv);
      fittedRef.current = `${runId}:${containerSize.w}:${containerSize.h}:${boardPx}`;
      audio.click();
    }
  }
  function zoomCenter(f) { zoomAt(containerSize.w / 2, containerSize.h / 2, f); }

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

  function onPointerDown(e) {
    if (modal || inputLockedRef.current) return;
    // Do not capture to the container: that retargets clicks away from arrows.
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const drag = dragRef.current;
    drag.moved = false;
    drag.startX = drag.lastX = e.clientX;
    drag.startY = drag.lastY = e.clientY;
    drag.pinchDist = 0; drag.pinchMid = null;
    if (pointersRef.current.size === 2) {
      const pts = [...pointersRef.current.values()];
      drag.pinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      drag.pinchMid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
      drag.moved = true;
    }
  }

  function onPointerMove(e) {
    if (!pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const rect = boardRef.current?.getBoundingClientRect();
    const drag = dragRef.current;
    if (pointersRef.current.size === 1) {
      const dx = e.clientX - drag.lastX, dy = e.clientY - drag.lastY;
      if (!drag.moved && Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) > 6) drag.moved = true;
      if (drag.moved) updateView(v => ({ ...v, tx: v.tx + dx, ty: v.ty + dy }), false);
      drag.lastX = e.clientX; drag.lastY = e.clientY;
    } else if (pointersRef.current.size === 2 && rect) {
      const pts = [...pointersRef.current.values()];
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const mid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
      const prevMid = drag.pinchMid;
      if (drag.pinchDist > 0 && prevMid) {
        const px = mid.x - rect.left, py = mid.y - rect.top;
        zoomAt(px, py, dist / drag.pinchDist, false);
        updateView(v => ({ ...v, tx: v.tx + (mid.x - prevMid.x), ty: v.ty + (mid.y - prevMid.y) }), false);
      }
      drag.pinchDist = dist; drag.pinchMid = mid;
    }
  }

  function onPointerUp(e) {
    pointersRef.current.delete(e.pointerId);
    const drag = dragRef.current;
    if (drag.moved) {
      suppressClickRef.current = true;
      schedule(() => { suppressClickRef.current = false; }, 150);
    }
    if (pointersRef.current.size === 0) {
      if (drag.moved) setView(viewRef.current);
      drag.pinchDist = 0; drag.pinchMid = null;
    } else {
      const [remaining] = [...pointersRef.current.values()];
      drag.startX = drag.lastX = remaining.x;
      drag.startY = drag.lastY = remaining.y;
      drag.pinchDist = 0; drag.pinchMid = null;
    }
  }

  const fitScale = fitViewFor(containerSize.w, containerSize.h, boardPx)?.scale || 1;
  const zoomPercent = Math.round((view.scale / fitScale) * 100);
  const isZoomedIn = zoomPercent > 115;

  return {
    boardRef, boardTransformRef, viewRef, containerSize, fitViewFor, updateView,
    fitScreen, zoomCenter, zoomPercent, isZoomedIn,
    onPointerDown, onPointerMove, onPointerUp,
    resetGestures, resetFit, suppressClickRef,
  };
}

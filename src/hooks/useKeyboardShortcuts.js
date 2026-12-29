import { useEffect, useRef } from 'react';

// Keeps a latest-actions ref so the native listener never captures stale level,
// modal or power-up state between renders.
export function useKeyboardShortcuts({ screen, inputLockedRef, actions }) {
  const actionsRef = useRef(actions);
  actionsRef.current = actions;

  useEffect(() => {
    if (screen !== 'game') return undefined;
    const onKeyDown = event => {
      const current = actionsRef.current;
      if (!current || event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target;
      if (target?.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target?.tagName || '')) return;
      const key = event.key;
      const lower = key.toLowerCase();
      if (key === 'Escape') {
        event.preventDefault();
        if (current.modal === 'pause') current.resume();
        else if (current.modal) return;
        else if (current.eraserMode) current.cancelEraser();
        else if (current.isGenerating) current.goToMenu();
        else if (!inputLockedRef.current) current.goToMenu();
        return;
      }
      if (current.modal || inputLockedRef.current) return;
      if (event.repeat && ['h', 'e', 'w', 'g', 'r', 'u'].includes(lower)) return;
      if (lower === 'h') { event.preventDefault(); current.useHint(); }
      else if (lower === 'e') { event.preventDefault(); current.toggleEraser(); }
      else if (lower === 'w') { event.preventDefault(); current.useWand(); }
      else if (lower === 'g') { event.preventDefault(); current.toggleGuides(); }
      else if (lower === 'r') { event.preventDefault(); current.restartLevel(); }
      else if (lower === 'u') { event.preventDefault(); current.undoMove(); }
      else if (key === '+' || key === '=') { event.preventDefault(); current.zoomCenter(1.25); }
      else if (key === '-' || key === '_') { event.preventDefault(); current.zoomCenter(0.8); }
      else if (key === '0') { event.preventDefault(); current.fitScreen(); }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, inputLockedRef]);
}

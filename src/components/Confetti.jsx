import React, { useMemo } from 'react';

export function Confetti() {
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

import React from 'react';

export function GenerationLoader({ label, showSpinner = false, onCancel }) {
  return (
    <div className="h-[100dvh] flex flex-col items-center justify-center gap-5 bg-slate-50 px-6 text-center" aria-busy="true">
      <div role="status" aria-live="polite" className="flex flex-col items-center gap-3">
        {showSpinner ? (
          <span className="h-10 w-10 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" aria-hidden="true" />
        ) : (
          <span className="h-10 w-10 animate-pulse rounded-2xl bg-blue-100" aria-hidden="true" />
        )}
        <p className="text-lg font-black text-slate-800">Preparing {label || 'level'}…</p>
        <p className="text-sm font-semibold text-slate-500">Building a solvable board</p>
      </div>
      <button
        type="button"
        onClick={onCancel}
        className="rounded-2xl bg-white px-5 py-3 text-sm font-extrabold text-slate-600 shadow-sm ring-1 ring-slate-200 active:scale-95"
      >
        Back to menu
      </button>
    </div>
  );
}

import React from 'react';
import { t } from '../game/i18n.js';

/**
 * Delayed generation skeleton. Shows a chapter-tinted placeholder board so the
 * transition into play keeps the visual language instead of a generic spinner.
 */
export function GenerationLoader({ label, showSpinner = false, onCancel, chapter, locale = 'en' }) {
  const theme = chapter?.theme || 'chapter-tutorial';
  return (
    <div className={`h-[100dvh] flex flex-col items-center justify-center gap-5 bg-surface-canvas px-6 text-center ${theme}`} aria-busy="true">
      <div className="board-surface rounded-2xl shadow-md p-4 w-40 h-40 flex items-center justify-center" aria-hidden="true">
        <div className="grid grid-cols-4 gap-1.5 w-full">
          {Array.from({ length: 16 }, (_, i) => (
            <span key={i} className="aspect-square rounded-sm bg-line-subtle animate-pulse" style={{ animationDelay: `${(i % 4) * 0.12}s` }} />
          ))}
        </div>
      </div>
      <div role="status" aria-live="polite" className="flex flex-col items-center gap-2">
        {showSpinner ? (
          <span className="h-10 w-10 animate-spin rounded-full border-4 border-line-subtle border-t-accent" aria-hidden="true" />
        ) : (
          <span className="h-10 w-10 animate-pulse rounded-2xl bg-accent-soft" aria-hidden="true" />
        )}
        <p className="text-lg font-black text-ink-strong">{t(locale, 'loader.preparing', { label: label || t(locale, 'common.level', { level: 1 }) })}</p>
        <p className="text-sm font-semibold text-ink-muted">{t(locale, 'loader.building')}</p>
        {chapter && <p className="ui-label mt-1">{chapter.name}</p>}
      </div>
      <button type="button" onClick={onCancel} className="ui-btn ui-btn-secondary px-5 py-3 text-sm">
        {t(locale, 'loader.back')}
      </button>
    </div>
  );
}

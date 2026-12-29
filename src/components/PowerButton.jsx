import React from 'react';
import { Icon } from './Icons.jsx';
import { t } from '../game/i18n.js';

/**
 * Power-up / tool button. Colour communicates state, never puzzle solution:
 *   idle    -> accent gradient
 *   active  -> warning gradient + focus ring (eraser/guide toggles)
 *   empty   -> neutral, disabled
 */
export function PowerButton({ label, icon, count, onClick, active, toggle, locale = 'en' }) {
  const disabled = !toggle && count === 0;
  const tone = active
    ? 'bg-gradient-to-br from-warning to-warning-strong ring-4 ring-warning-soft'
    : disabled
      ? 'bg-line-strong'
      : 'bg-gradient-to-br from-accent to-accent-strong';
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-pressed={toggle ? Boolean(active) : undefined}
      aria-label={count === null ? label : t(locale, 'power.count', { label, count })}
      className={`relative rounded-xl py-2 flex flex-col items-center justify-center gap-0.5 font-extrabold text-ink-inverse shadow-md active:scale-95 transition disabled:cursor-not-allowed ${tone}`}
    >
      <Icon name={icon} className="w-6 h-6" />
      <span className="text-2xs leading-none">{label}</span>
      {count !== null && (
        <span className="absolute -top-1.5 -right-1.5 bg-surface-raised text-accent text-2xs font-black min-w-[20px] h-5 px-1 rounded-full shadow flex items-center justify-center">
          {count}
        </span>
      )}
      {toggle && active && (
        <span className="absolute -top-1.5 -right-1.5 bg-success text-ink-inverse text-2xs font-black w-5 h-5 rounded-full shadow flex items-center justify-center">
          <Icon name="check" className="w-3 h-3" />
        </span>
      )}
    </button>
  );
}

import React from 'react';
import { Icon } from './Icons.jsx';
import { t } from '../game/i18n.js';

/**
 * Power-up / tool button. Colour communicates state, never puzzle solution:
 *   idle    -> glossy white tile with lavender icon bubble
 *   active  -> glossy gold tile + check badge (eraser/guide toggles)
 *   empty   -> muted tile, disabled
 */
export function PowerButton({ label, icon, count, onClick, active, toggle, locale = 'en' }) {
  const disabled = !toggle && count === 0;
  const stateClass = active ? 'is-active' : disabled ? 'is-disabled' : '';
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-pressed={toggle ? Boolean(active) : undefined}
      aria-label={count === null ? label : t(locale, 'power.count', { label, count })}
      className={`game-power-btn ${stateClass}`}
    >
      <span className="game-power-icon" aria-hidden="true"><Icon name={icon} className="w-5 h-5" /></span>
      <span className="game-power-label">{label}</span>
      {count !== null && (
        <span className="game-power-count">{count}</span>
      )}
      {toggle && active && (
        <span className="game-power-check">
          <Icon name="check" className="w-3 h-3" />
        </span>
      )}
    </button>
  );
}

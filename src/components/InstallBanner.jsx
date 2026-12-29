import React from 'react';
import { t } from '../game/i18n.js';
import { useInstallPrompt } from '../hooks/useInstallPrompt.js';
import { Icon } from './Icons.jsx';

export function InstallBanner({ locale }) {
  const { canInstall, showIosHint, install, dismiss } = useInstallPrompt();
  if (!canInstall && !showIosHint) return null;

  return (
    <aside
      role="region"
      aria-label={t(locale, 'install.title')}
      className="fixed left-1/2 bottom-3 z-toast -translate-x-1/2 w-[calc(100%-1.5rem)] max-w-md rounded-2xl border border-line-subtle bg-surface-raised shadow-xl px-3 py-2.5 flex items-center gap-2.5"
    >
      <span className="w-9 h-9 rounded-xl bg-accent text-ink-inverse flex items-center justify-center shrink-0" aria-hidden="true">
        <Icon name="download" className="w-4 h-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-xs font-black text-ink truncate">{t(locale, 'install.title')}</span>
        <span className="block text-2xs font-semibold text-ink-muted truncate">
          {showIosHint ? t(locale, 'install.iosDesc') : t(locale, 'install.desc')}
        </span>
      </span>
      {canInstall && (
        <button
          type="button"
          onClick={install}
          className="ui-btn shrink-0 rounded-xl bg-accent text-ink-inverse px-3 py-2 text-xs font-extrabold"
        >
          {t(locale, 'install.button')}
        </button>
      )}
      <button
        type="button"
        onClick={dismiss}
        aria-label={t(locale, 'install.dismiss')}
        className="w-11 h-11 rounded-full bg-surface-sunken text-ink-muted hover:text-ink flex items-center justify-center shrink-0 active:scale-95 transition"
      >
        <Icon name="x" className="w-4 h-4" />
      </button>
    </aside>
  );
}

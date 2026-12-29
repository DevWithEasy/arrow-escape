import React from 'react';
import { t } from '../game/i18n.js';
import { loadSave } from '../game/save.js';
import { reportCrash } from '../game/crash.js';

// The on-screen detail is capped so a pathological message cannot make the
// crash screen itself unusable. It is the player's own device, so showing it
// costs no privacy: the scrubbed copy goes to the crash reporter instead.
const MAX_MESSAGE = 300;
const MAX_STACK = 600;

function describeError(error, info) {
  const message = String(error?.message ?? error ?? 'Unknown error').slice(0, MAX_MESSAGE);
  const stack = String(info?.componentStack ?? '').trim().slice(0, MAX_STACK);
  return [message, stack].filter(Boolean).join('\n\n');
}

export function ErrorFallback({ onReload, locale = 'en', detail = null }) {
  return (
    <main role="alert" className="min-h-[100dvh] bg-surface-canvas flex items-center justify-center p-6 text-center">
      <section className="w-full max-w-sm rounded-2xl bg-surface-raised p-6 shadow-xl">
        <div className="text-5xl mb-3" aria-hidden="true">🧩</div>
        <h1 className="text-2xl font-black text-ink-strong">{t(locale, 'error.title')}</h1>
        <p className="mt-2 text-sm font-semibold text-ink-muted">{t(locale, 'error.body')}</p>
        <button type="button" onClick={onReload} className="ui-btn ui-btn-accent mt-5 w-full !min-h-11 rounded-xl px-4 py-3">{t(locale, 'error.reload')}</button>
        {detail ? (
          <details className="mt-4 text-left">
            <summary className="cursor-pointer text-xs font-semibold text-ink-muted">{t(locale, 'error.details')}</summary>
            <p className="mt-2 text-[11px] leading-relaxed text-ink-muted">{t(locale, 'error.detailsHint')}</p>
            <pre className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-surface-canvas p-2 text-[10px] leading-relaxed text-ink-muted">{detail}</pre>
          </details>
        ) : null}
      </section>
    </main>
  );
}

export default class ErrorBoundary extends React.Component {
  state = { hasError: false, detail: null, locale: 'en' };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error('Arrow Escape rendering error', error, info);

    // The crash screen should speak the player's language, and it should say
    // what actually broke. A generic "something went wrong" tells a player
    // nothing and forces a developer to ask them to open DevTools.
    let locale = 'en';
    try {
      locale = loadSave()?.locale === 'bn' ? 'bn' : 'en';
    } catch {
      // A broken save must not break the crash screen.
    }
    this.setState({ locale, detail: describeError(error, info) });

    // Crash reporting is opt-in and reads consent from the save, so a player
    // who never granted it produces no report at all. The report itself is
    // scrubbed by `reportCrash`: no save contents, no paths, no free text.
    try {
      const componentName = info?.componentStack?.split('\n')[1]?.trim();
      reportCrash(loadSave(), error, {
        component: componentName || 'ErrorBoundary',
        screen: 'error',
      });
    } catch {
      // Reporting must never turn a bug into a second bug.
    }
  }

  render() {
    if (this.state.hasError) {
      return <ErrorFallback
        locale={this.state.locale}
        detail={this.state.detail}
        onReload={() => {
          if (typeof window !== 'undefined') window.location.reload();
        }}
      />;
    }
    return this.props.children;
  }
}

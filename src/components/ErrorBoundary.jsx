import React from 'react';

export function ErrorFallback({ onReload }) {
  return (
    <main role="alert" className="min-h-[100dvh] bg-slate-50 flex items-center justify-center p-6 text-center">
      <section className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-xl">
        <div className="text-5xl mb-3" aria-hidden="true">🧩</div>
        <h1 className="text-2xl font-black text-slate-800">Something went wrong</h1>
        <p className="mt-2 text-sm font-semibold text-slate-500">Arrow Escape hit an unexpected error. Your saved progress is still safe.</p>
        <button type="button" onClick={onReload} className="mt-5 min-h-11 w-full rounded-2xl bg-blue-600 px-4 py-3 font-extrabold text-white shadow-lg active:scale-[.98] transition">Reload Arrow Escape</button>
      </section>
    </main>
  );
}

export default class ErrorBoundary extends React.Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error('Arrow Escape rendering error', error, info);
  }

  render() {
    if (this.state.hasError) {
      return <ErrorFallback onReload={() => {
        if (typeof window !== 'undefined') window.location.reload();
      }} />;
    }
    return this.props.children;
  }
}

import { useCallback, useEffect, useState } from 'react';

const DISMISS_KEY = 'arrow-escape-install-dismissed';

function isStandaloneMode() {
  if (typeof window === 'undefined') return false;
  return Boolean(
    window.matchMedia?.('(display-mode: standalone)').matches
    || window.navigator?.standalone === true,
  );
}

function isIosSafari() {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator?.userAgent || '';
  const isIos = /iPad|iPhone|iPod/.test(ua) && !window.MSStream;
  const isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);
  return isIos && isSafari;
}

function readDismissed() {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(DISMISS_KEY) === '1';
  } catch {
    return false;
  }
}

export function useInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [installed, setInstalled] = useState(isStandaloneMode);
  const [dismissed, setDismissed] = useState(readDismissed);
  const [iosHint, setIosHint] = useState(() => isIosSafari() && !isStandaloneMode());

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const onBeforeInstall = event => {
      event.preventDefault();
      setDeferredPrompt(event);
      setIosHint(false);
    };
    const onInstalled = () => {
      setInstalled(true);
      setDeferredPrompt(null);
      setIosHint(false);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const install = useCallback(async () => {
    if (!deferredPrompt) return false;
    deferredPrompt.prompt();
    try {
      const choice = await deferredPrompt.userChoice;
      setDeferredPrompt(null);
      if (choice?.outcome === 'accepted') {
        setInstalled(true);
        return true;
      }
      return false;
    } catch {
      setDeferredPrompt(null);
      return false;
    }
  }, [deferredPrompt]);

  const dismiss = useCallback(() => {
    setDismissed(true);
    try {
      if (typeof localStorage !== 'undefined') localStorage.setItem(DISMISS_KEY, '1');
    } catch { /* ignore storage errors */ }
  }, []);

  const canInstall = Boolean(deferredPrompt) && !installed && !dismissed;
  const showIosHint = iosHint && !installed && !dismissed && !deferredPrompt;
  return { canInstall, showIosHint, install, dismiss };
}

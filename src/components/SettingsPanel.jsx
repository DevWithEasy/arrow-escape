import React from 'react';
import { LOCALES, normaliseLocale, t } from '../game/i18n.js';
import { PURPOSES, normaliseConsent } from '../game/consent.js';

function SettingToggle({ label, description, value, onClick, locale }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={Boolean(value)}
      aria-label={label}
      onClick={onClick}
      className="ui-btn w-full rounded-md bg-surface-sunken px-3 py-2 text-left justify-between"
    >
      <span>
        <span className="block text-sm font-extrabold text-ink">{label}</span>
        {description && <span className="block text-xs font-semibold text-ink-muted">{description}</span>}
      </span>
      <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-black ${value ? 'bg-success text-ink-inverse' : 'bg-line-strong text-ink-muted'}`}>
        {value ? t(locale, 'settings.on') : t(locale, 'settings.off')}
      </span>
    </button>
  );
}

/**
 * Volume slider. `input[type=range]` is keyboard operable and exposes its value
 * to assistive tech, so no custom ARIA plumbing is needed.
 */
function VolumeSlider({ label, value, onChange, disabled, locale }) {
  const percent = Math.round(Math.min(1, Math.max(0, Number(value) || 0)) * 100);
  return (
    <label className={`block rounded-md bg-surface-sunken px-3 py-2 ${disabled ? 'opacity-50' : ''}`}>
      <span className="flex items-center justify-between">
        <span className="text-sm font-extrabold text-ink">{label}</span>
        <span className="text-xs font-black tabular-nums text-ink-muted">{percent}%</span>
      </span>
      <input
        type="range"
        min="0"
        max="100"
        step="5"
        value={percent}
        disabled={disabled}
        aria-label={label}
        aria-valuetext={`${percent} percent`}
        onChange={event => onChange(Number(event.target.value) / 100)}
        className="mt-2 h-6 w-full cursor-pointer accent-accent disabled:cursor-not-allowed"
      />
    </label>
  );
}

/**
 * Language picker. A radio group rather than a dropdown: two options, and a
 * dropdown would hide the current choice behind an extra tap.
 */
function LanguagePicker({ locale, onChange }) {
  return (
    <fieldset className="rounded-md bg-surface-sunken px-3 py-2">
      <legend className="text-sm font-extrabold text-ink">{t(locale, 'menu.language')}</legend>
      <div className="mt-2 flex gap-2">
        {LOCALES.map(code => {
          const active = code === locale;
          return (
            <button
              key={code}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(code)}
              className={`flex-1 rounded-md px-3 py-2 text-sm font-extrabold transition ${
                active ? 'bg-accent text-ink-inverse' : 'bg-surface-raised text-ink-muted border border-line-subtle'
              }`}
            >
              {code === 'bn' ? 'বাংলা' : 'English'}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

/**
 * Privacy controls.
 *
 * Every switch starts off and each one maps to a single consent purpose, so
 * what the player sees is exactly what the code checks. The note states the
 * default rather than burying it in a policy page.
 */
function PrivacyControls({ save, onToggleConsent, onExportSave, onDeleteCloud, locale }) {
  const consent = normaliseConsent(save.consent);
  return (
    <section className="mt-4 border-t border-line-subtle pt-4">
      <h3 className="text-sm font-black text-ink mb-2">{t(locale, 'settings.privacy')}</h3>
      <p className="text-2xs leading-relaxed font-semibold text-ink-faint mb-2">
        {t(locale, 'settings.privacyNote')}
      </p>
      <div className="grid grid-cols-1 gap-2">
        {PURPOSES.map(purpose => (
          <SettingToggle
            key={purpose}
            locale={locale}
            label={t(locale, `settings.${purpose}`)}
            description={t(locale, `settings.${purpose}Desc`)}
            value={consent[purpose]}
            onClick={() => onToggleConsent(purpose)}
          />
        ))}
      </div>
      <div className="mt-2 grid grid-cols-1 gap-2">
        <button
          type="button"
          onClick={onExportSave}
          className="ui-btn w-full rounded-md bg-surface-sunken px-3 py-2 text-left justify-start text-sm font-extrabold text-ink"
        >
          {t(locale, 'settings.exportSave')}
        </button>
        <button
          type="button"
          onClick={onDeleteCloud}
          className="ui-btn w-full rounded-md bg-surface-sunken px-3 py-2 text-left justify-start text-sm font-extrabold text-danger"
        >
          {t(locale, 'settings.deleteCloud')}
        </button>
      </div>
      {/* The legal pages are part of the build, so they open with no network. */}
      <div className="mt-2 flex gap-2">
        <a
          href="privacy.html"
          target="_blank"
          rel="noopener noreferrer"
          className="ui-btn flex-1 rounded-md bg-surface-sunken px-3 py-2 text-xs font-extrabold text-ink"
        >
          {t(locale, 'settings.privacyPolicy')}
        </a>
        <a
          href="terms.html"
          target="_blank"
          rel="noopener noreferrer"
          className="ui-btn flex-1 rounded-md bg-surface-sunken px-3 py-2 text-xs font-extrabold text-ink"
        >
          {t(locale, 'settings.terms')}
        </a>
      </div>
      <p className="text-2xs leading-relaxed font-semibold text-ink-faint mt-1">
        {t(locale, 'settings.legalNote')}
      </p>
    </section>
  );
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
      <path fill="#4285F4" d="M21.8 12.2c0-.7-.1-1.4-.2-2H12v3.9h5.5a4.7 4.7 0 0 1-2 3.1v2.6h3.2c1.9-1.8 3.1-4.3 3.1-7.6Z" />
      <path fill="#34A853" d="M12 22c2.7 0 5-.9 6.7-2.4l-3.2-2.6c-.9.6-2.1 1-3.5 1-2.7 0-5-1.8-5.8-4.3H2.9v2.7A10 10 0 0 0 12 22Z" />
      <path fill="#FBBC05" d="M6.2 13.7a6 6 0 0 1 0-3.4V7.6H2.9a10 10 0 0 0 0 8.8l3.3-2.7Z" />
      <path fill="#EA4335" d="M12 6c1.5 0 2.8.5 3.8 1.5l2.9-2.9A10 10 0 0 0 2.9 7.6l3.3 2.7C7 7.8 9.3 6 12 6Z" />
    </svg>
  );
}

/**
 * Optional Google Sign-In section for cross-device cloud progress sync.
 * Renders cleanly in guest mode when Firebase is not configured.
 */
function AccountControls({ authUser, authBusy, firebaseReady, onSignInGoogle, onSignOutGoogle, onSyncNow, locale }) {
  return (
    <section className="mb-4 pb-4 border-b border-line-subtle">
      <h3 className="text-sm font-black text-ink mb-2">{t(locale, 'account.title')}</h3>
      {authUser ? (
        <div className="rounded-md bg-surface-sunken p-3 space-y-2">
          <div className="flex items-center gap-2.5 min-w-0">
            {authUser.photoURL ? (
              <img src={authUser.photoURL} alt="" className="w-9 h-9 rounded-full shrink-0 border border-line-subtle" referrerPolicy="no-referrer" />
            ) : (
              <span className="w-9 h-9 rounded-full bg-accent text-ink-inverse font-black text-sm flex items-center justify-center shrink-0" aria-hidden="true">
                {(authUser.displayName || 'P').slice(0, 1).toUpperCase()}
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-extrabold text-ink truncate">{authUser.displayName}</p>
              {authUser.email && <p className="text-2xs font-semibold text-ink-muted truncate">{authUser.email}</p>}
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={authBusy}
              onClick={onSyncNow}
              className="ui-btn flex-1 rounded-md bg-accent text-ink-inverse text-xs font-extrabold py-2 disabled:opacity-60"
            >
              {t(locale, 'account.syncNow')}
            </button>
            <button
              type="button"
              disabled={authBusy}
              onClick={onSignOutGoogle}
              className="ui-btn flex-1 rounded-md bg-surface-raised border border-line-subtle text-ink text-xs font-extrabold py-2 disabled:opacity-60"
            >
              {t(locale, 'account.signOut')}
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          <button
            type="button"
            disabled={!firebaseReady || authBusy}
            onClick={onSignInGoogle}
            className="ui-btn w-full rounded-md bg-surface-raised border border-line-subtle text-ink font-extrabold py-2.5 px-3 gap-2 justify-center disabled:opacity-60"
          >
            <GoogleMark />
            <span>{authBusy ? t(locale, 'account.signingIn') : t(locale, 'account.signInGoogle')}</span>
          </button>
          {!firebaseReady && (
            <p className="text-2xs leading-relaxed font-semibold text-ink-faint">
              {t(locale, 'account.notConfigured')}
            </p>
          )}
        </div>
      )}
    </section>
  );
}

export function SettingsPanel({
  save,
  locale: localeProp,
  hideHeading = false,
  authUser = null,
  authBusy = false,
  firebaseReady = false,
  onSignInGoogle,
  onSignOutGoogle,
  onSyncNow,
  onSetLocale,
  onToggleConsent,
  onExportSave,
  onDeleteCloud,
  onToggleSound,
  onToggleHaptics,
  onToggleMonochrome,
  onToggleHighContrast,
  onToggleRelaxed,
  onSetVolume,
  onReset,
}) {
  const soundOn = save.sound !== false;
  const locale = normaliseLocale(localeProp ?? save.locale);
  return (
    <div className="pt-1 text-left">
      {!hideHeading && <h3 className="text-sm font-black text-ink mb-2">{t(locale, 'settings.title')}</h3>}
      <AccountControls
        authUser={authUser}
        authBusy={authBusy}
        firebaseReady={firebaseReady}
        onSignInGoogle={onSignInGoogle}
        onSignOutGoogle={onSignOutGoogle}
        onSyncNow={onSyncNow}
        locale={locale}
      />
      <div className="grid grid-cols-1 gap-2">
        <LanguagePicker locale={locale} onChange={onSetLocale} />
        <SettingToggle locale={locale} label={t(locale, 'settings.sound')} value={soundOn} onClick={onToggleSound} />
        <VolumeSlider
          locale={locale}
          label={t(locale, 'settings.musicVolume')}
          value={save.musicVolume ?? 0.35}
          onChange={value => onSetVolume?.('musicVolume', value)}
          disabled={!soundOn}
        />
        <VolumeSlider
          locale={locale}
          label={t(locale, 'settings.sfxVolume')}
          value={save.sfxVolume ?? 0.7}
          onChange={value => onSetVolume?.('sfxVolume', value)}
          disabled={!soundOn}
        />
        <SettingToggle locale={locale} label={t(locale, 'settings.haptics')} description={t(locale, 'settings.hapticsDesc')} value={save.haptics} onClick={onToggleHaptics} />
        <SettingToggle locale={locale} label={t(locale, 'settings.monochrome')} description={t(locale, 'settings.monochromeDesc')} value={save.monochrome !== false} onClick={onToggleMonochrome} />
        <SettingToggle locale={locale} label={t(locale, 'settings.highContrast')} description={t(locale, 'settings.highContrastDesc')} value={save.highContrast} onClick={onToggleHighContrast} />
        <SettingToggle locale={locale} label={t(locale, 'settings.relaxed')} description={t(locale, 'settings.relaxedDesc')} value={save.relaxed} onClick={onToggleRelaxed} />
      </div>
      <button type="button" onClick={onReset} className="ui-btn w-full mt-3 rounded-md bg-danger-soft text-danger font-extrabold">
        {t(locale, 'settings.resetProgress')}
      </button>
      <p className="text-2xs leading-relaxed font-semibold text-ink-faint mt-3">
        {t(locale, 'settings.shortcuts')}
      </p>
      <PrivacyControls
        save={save}
        locale={locale}
        onToggleConsent={onToggleConsent}
        onExportSave={onExportSave}
        onDeleteCloud={onDeleteCloud}
      />
    </div>
  );
}

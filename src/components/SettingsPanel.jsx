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

export function SettingsPanel({
  save,
  locale: localeProp,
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
    <div className="mt-4 border-t border-line-subtle pt-4 text-left">
      <h3 className="text-sm font-black text-ink mb-2">{t(locale, 'settings.title')}</h3>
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

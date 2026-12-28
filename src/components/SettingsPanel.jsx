import React from 'react';

function SettingToggle({ label, description, value, onClick }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={Boolean(value)}
      aria-label={label}
      onClick={onClick}
      className="min-h-11 w-full rounded-xl bg-slate-100 px-3 py-2 text-left flex items-center justify-between gap-3 active:scale-[.98] transition"
    >
      <span>
        <span className="block text-sm font-extrabold text-slate-700">{label}</span>
        {description && <span className="block text-[11px] font-semibold text-slate-500">{description}</span>}
      </span>
      <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-black ${value ? 'bg-emerald-500 text-white' : 'bg-slate-300 text-slate-600'}`}>{value ? 'On' : 'Off'}</span>
    </button>
  );
}

export function SettingsPanel({ save, onToggleSound, onToggleHaptics, onToggleMonochrome, onToggleHighContrast, onToggleRelaxed, onReset }) {
  return (
    <div className="mt-4 border-t border-slate-100 pt-4 text-left">
      <h3 className="text-sm font-black text-slate-700 mb-2">Settings</h3>
      <div className="grid grid-cols-1 gap-2">
        <SettingToggle label="Sound" value={save.sound} onClick={onToggleSound} />
        <SettingToggle label="Haptics" description="Optional device vibration" value={save.haptics} onClick={onToggleHaptics} />
        <SettingToggle label="Classic monochrome" description="Black arrows on white (harder & minimal)" value={save.monochrome !== false} onClick={onToggleMonochrome} />
        <SettingToggle label="High contrast" description="Colorblind-friendly arrow palette" value={save.highContrast} onClick={onToggleHighContrast} />
        <SettingToggle label="Relaxed / Practice" description="Blocked arrows never cost a heart" value={save.relaxed} onClick={onToggleRelaxed} />
      </div>
      <button type="button" onClick={onReset} className="min-h-11 w-full mt-3 rounded-xl bg-rose-50 text-rose-700 font-extrabold py-2 active:scale-[.98] transition">Reset progress</button>
      <p className="text-[10px] leading-relaxed font-semibold text-slate-400 mt-3">Keyboard: H hint · E eraser · W wand · G guide · R restart · + / − zoom · 0 fit · Esc menu</p>
    </div>
  );
}

import React from 'react';
import { Icon } from './Icons.jsx';

export function PowerButton({ label, icon, count, onClick, active, toggle }) {
  const disabled = !toggle && count === 0;
  return (
    <button onClick={onClick} disabled={disabled} aria-label={count === null ? label : `${label}, ${count} remaining`} className={`relative rounded-2xl py-2 flex flex-col items-center justify-center gap-0.5 font-extrabold text-white shadow-md active:scale-95 transition disabled:cursor-not-allowed ${active ? 'bg-gradient-to-br from-amber-400 to-orange-500 ring-4 ring-amber-200' : disabled ? 'bg-slate-300' : 'bg-gradient-to-br from-blue-500 to-blue-700'}`}>
      <Icon name={icon} className="w-6 h-6" />
      <span className="text-[11px] leading-none">{label}</span>
      {count !== null && <span className="absolute -top-1.5 -right-1.5 bg-white text-blue-700 text-[11px] font-black min-w-[20px] h-5 px-1 rounded-full shadow flex items-center justify-center">{count}</span>}
      {toggle && active && <span className="absolute -top-1.5 -right-1.5 bg-emerald-500 text-white text-[11px] font-black w-5 h-5 rounded-full shadow flex items-center justify-center"><Icon name="check" className="w-3 h-3" /></span>}
    </button>
  );
}

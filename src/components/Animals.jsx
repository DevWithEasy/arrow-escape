import React from 'react';

export function Sheep({ cx, cy, s, happy }) {
  return (
    <g transform={`translate(${cx},${cy}) scale(${s / 110})`}><g className={happy ? 'animate-happy' : 'animate-bob'}>
      <rect x="-22" y="22" width="8" height="16" rx="4" fill="#475569" /><rect x="14" y="22" width="8" height="16" rx="4" fill="#475569" />
      <circle cx="-24" cy="-14" r="19" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" /><circle cx="0" cy="-22" r="22" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" />
      <circle cx="24" cy="-14" r="19" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" /><circle cx="-16" cy="4" r="17" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" />
      <circle cx="16" cy="4" r="17" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" /><circle cx="0" cy="-2" r="23" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" />
      <ellipse cx="0" cy="10" rx="15" ry="12" fill="#334155" />
      <ellipse cx="-16" cy="2" rx="7" ry="5" fill="#334155" transform="rotate(-30 -16 2)" /><ellipse cx="16" cy="2" rx="7" ry="5" fill="#334155" transform="rotate(30 16 2)" />
      <circle cx="-6" cy="8" r="3.2" fill="#fff" /><circle cx="6" cy="8" r="3.2" fill="#fff" /><circle cx="-6" cy="8.5" r="1.6" fill="#0f172a" /><circle cx="6" cy="8.5" r="1.6" fill="#0f172a" />
      <path d="M-4 15 Q0 18 4 15" stroke="#fff" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      <circle cx="-11" cy="13" r="3" fill="#fda4af" opacity="0.8" /><circle cx="11" cy="13" r="3" fill="#fda4af" opacity="0.8" />
      {happy && (<g fill="#ef4444"><path className="animate-heart-rise" d="M-30 -34 c-3-4-9-1-9 3 0 3 4 5 9 8 5-3 9-5 9-8 0-4-6-7-9-3z" /><path className="animate-heart-rise" style={{ animationDelay: '.4s' }} d="M26 -40 c-3-4-9-1-9 3 0 3 4 5 9 8 5-3 9-5 9-8 0-4-6-7-9-3z" /></g>)}
    </g></g>
  );
}

export function Penguin({ cx, cy, s, happy }) {
  return (
    <g transform={`translate(${cx},${cy}) scale(${s / 110})`}><g className={happy ? 'animate-happy' : 'animate-bob'}>
      <ellipse cx="-27" cy="6" rx="8" ry="18" fill="#1e3a5f" transform="rotate(18 -27 6)" /><ellipse cx="27" cy="6" rx="8" ry="18" fill="#1e3a5f" transform="rotate(-18 27 6)" />
      <ellipse cx="0" cy="4" rx="27" ry="34" fill="#1e3a5f" />
      <ellipse cx="0" cy="12" rx="17" ry="22" fill="#f8fafc" />
      <circle cx="-9" cy="-10" r="6" fill="#fff" /><circle cx="9" cy="-10" r="6" fill="#fff" /><circle cx="-9" cy="-9" r="3" fill="#0f172a" /><circle cx="9" cy="-9" r="3" fill="#0f172a" />
      <polygon points="-5,-2 5,-2 0,4" fill="#f59e0b" />
      <circle cx="-14" cy="0" r="4" fill="#fda4af" opacity="0.85" /><circle cx="14" cy="0" r="4" fill="#fda4af" opacity="0.85" />
      <ellipse cx="-11" cy="38" rx="9" ry="4.5" fill="#f59e0b" /><ellipse cx="11" cy="38" rx="9" ry="4.5" fill="#f59e0b" />
      {happy && (<g fill="#ef4444"><path className="animate-heart-rise" d="M-30 -38 c-3-4-9-1-9 3 0 3 4 5 9 8 5-3 9-5 9-8 0-4-6-7-9-3z" /><path className="animate-heart-rise" style={{ animationDelay: '.5s' }} d="M26 -44 c-3-4-9-1-9 3 0 3 4 5 9 8 5-3 9-5 9-8 0-4-6-7-9-3z" /></g>)}
    </g></g>
  );
}

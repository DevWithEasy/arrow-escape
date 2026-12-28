import React from 'react';
import { Icon } from './Icons.jsx';

const stopBoardEvent = event => event.stopPropagation();

export function ZoomControls({ onZoomIn, onZoomOut, onFit, zoomedIn, zoomPercent }) {
  return <>
    {zoomedIn && (
      <button
        type="button"
        onClick={event => { event.stopPropagation(); onFit(); }}
        onPointerDown={stopBoardEvent}
        onPointerUp={stopBoardEvent}
        onPointerCancel={stopBoardEvent}
        className="zoom-indicator absolute left-2 bottom-16 z-10 flex items-center gap-1.5 rounded-full bg-slate-900/85 px-3 py-1.5 text-[11px] font-extrabold text-white shadow-lg"
        aria-label="Zoomed in — tap to fit board"
      >
        <Icon name="fit" className="w-4 h-4" /> Zoom {zoomPercent}% · Fit
      </button>
    )}
    <div
      className="absolute right-2 top-2 flex flex-col gap-1.5 z-10"
      onPointerDown={stopBoardEvent}
      onPointerUp={stopBoardEvent}
      onPointerCancel={stopBoardEvent}
      onClick={stopBoardEvent}
    >
      <button type="button" onClick={onZoomIn} className="w-9 h-9 rounded-xl bg-white shadow-md border border-slate-100 text-slate-700 flex items-center justify-center active:scale-90 transition" aria-label="Zoom in"><Icon name="zoomIn" className="w-5 h-5" /></button>
      <button type="button" onClick={onZoomOut} className="w-9 h-9 rounded-xl bg-white shadow-md border border-slate-100 text-slate-700 flex items-center justify-center active:scale-90 transition" aria-label="Zoom out"><Icon name="zoomOut" className="w-5 h-5" /></button>
      <button type="button" onClick={onFit} className="w-9 h-9 rounded-xl bg-white shadow-md border border-slate-100 text-slate-700 flex items-center justify-center active:scale-90 transition" aria-label="Fit to screen"><Icon name="fit" className="w-5 h-5" /></button>
    </div>
  </>;
}

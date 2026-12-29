import React from 'react';
import { Icon } from './Icons.jsx';
import { t } from '../game/i18n.js';

const stopBoardEvent = event => event.stopPropagation();

export function ZoomControls({ onZoomIn, onZoomOut, onFit, zoomedIn, zoomPercent, locale = 'en' }) {
  return (
    <>
      {zoomedIn && (
        <button
          type="button"
          onClick={event => { event.stopPropagation(); onFit(); }}
          onPointerDown={stopBoardEvent}
          onPointerUp={stopBoardEvent}
          onPointerCancel={stopBoardEvent}
          className="zoom-indicator game-zoom-chip absolute left-3 bottom-3 z-raised flex items-center gap-1.5"
          aria-label={t(locale, 'hud.zoomedIn')}
        >
          <Icon name="fit" className="w-4 h-4" /> {t(locale, 'hud.zoomLabel', { percent: zoomPercent })}
        </button>
      )}
      <div
        className="game-zoom-dock absolute right-2.5 top-2.5 flex flex-col gap-1 z-raised"
        onPointerDown={stopBoardEvent}
        onPointerUp={stopBoardEvent}
        onPointerCancel={stopBoardEvent}
        onClick={stopBoardEvent}
      >
        <button type="button" onClick={onZoomIn} className="ui-icon-btn game-zoom-btn" aria-label={t(locale, 'hud.zoomIn')}>
          <Icon name="zoomIn" className="w-5 h-5" />
        </button>
        <button type="button" onClick={onZoomOut} className="ui-icon-btn game-zoom-btn" aria-label={t(locale, 'hud.zoomOut')}>
          <Icon name="zoomOut" className="w-5 h-5" />
        </button>
        <button type="button" onClick={onFit} className="ui-icon-btn game-zoom-btn" aria-label={t(locale, 'hud.fit')}>
          <Icon name="fit" className="w-5 h-5" />
        </button>
      </div>
    </>
  );
}

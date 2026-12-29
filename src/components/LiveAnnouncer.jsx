import React from 'react';

/**
 * Visually hidden live regions for screen-reader users.
 *
 * Two regions are used deliberately:
 *   polite   -> non-urgent state (hint used, combo, revive)
 *   assertive-> must interrupt (heart lost, level complete)
 *
 * `sr-only` keeps the text out of the visual layout while leaving it in the
 * accessibility tree, so nothing changes for sighted players.
 */
export function LiveAnnouncer({ polite = '', assertive = '' }) {
  return (
    <>
      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only" data-live="polite">
        {polite}
      </div>
      <div role="alert" aria-live="assertive" aria-atomic="true" className="sr-only" data-live="assertive">
        {assertive}
      </div>
    </>
  );
}

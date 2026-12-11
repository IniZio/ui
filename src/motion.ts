import { useState } from 'react';

/** True while the last input was a key, so an overlay opened or closed from the keyboard shows at once. */
let keyboard = false;

if (typeof document !== 'undefined') {
  document.addEventListener('keydown', () => (keyboard = true), true);
  document.addEventListener('pointerdown', () => (keyboard = false), true);
}

/** Whether the overlay's latest open or close came from the keyboard. It is read when open changes. */
export function useInstant(open: boolean): boolean {
  const [seen, setSeen] = useState({ open, instant: false });
  if (seen.open !== open) {
    const next = { open, instant: keyboard };
    setSeen(next);
    return next.instant;
  }
  return seen.instant;
}

import { useSyncExternalStore } from 'react';

/** The width below which overlays are bottom sheets. os.js reads the same query. */
export const NARROW = '(width < 640px)';

function subscribe(changed: () => void) {
  const query = matchMedia(NARROW);
  query.addEventListener('change', changed);
  return () => query.removeEventListener('change', changed);
}

/** Whether the window is phone width, so an overlay opens as a bottom sheet. */
export function useNarrow(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => matchMedia(NARROW).matches,
    () => false,
  );
}

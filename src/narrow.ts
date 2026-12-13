import { useCallback, useSyncExternalStore } from 'react';

/** The width below which overlays are bottom sheets. os.js reads the same query. */
export const NARROW = '(width < 640px)';
/** The width below which the sidebar is a drawer that the header's toggle opens. os.js reads the same query. */
export const DRAWER = '(width < 1024px)';
/** The tablet width, where a sidebar the product did not fix to a form shows as the rail. */
export const TABLET = '(640px <= width < 1024px)';

/** Whether the window matches a media query, kept in step as the window changes. */
export function useMedia(query: string): boolean {
  const subscribe = useCallback(
    (changed: () => void) => {
      if (typeof matchMedia !== 'function') return () => {};
      const list = matchMedia(query);
      list.addEventListener('change', changed);
      return () => list.removeEventListener('change', changed);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => typeof matchMedia === 'function' && matchMedia(query).matches,
    () => false,
  );
}

/** Whether the window is phone width, so an overlay opens as a bottom sheet. */
export function useNarrow(): boolean {
  return useMedia(NARROW);
}

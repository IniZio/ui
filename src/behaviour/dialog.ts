import type { Behaviour } from './behaviour';

const TABBABLE = 'a[href],button,input,select,textarea,summary,[tabindex]';

export function tabbables(dialog: Element): HTMLElement[] {
  return [...dialog.querySelectorAll<HTMLElement>(TABBABLE)].filter(
    (el) => el.tabIndex >= 0 && !el.matches(':disabled') && el.getClientRects().length > 0,
  );
}

/** The one focus trap: Tab and Shift+Tab wrap inside the layer instead of leaving it. */
export function wrapTab(event: KeyboardEvent, layer: Element) {
  if (event.key !== 'Tab' || event.defaultPrevented) return;
  const items = tabbables(layer);
  const first = items[0];
  const last = items[items.length - 1];
  if (!first || !last) return;
  const leaving = event.shiftKey
    ? event.target === first || event.target === layer
    : event.target === last;
  if (!leaving) return;
  event.preventDefault();
  (event.shiftKey ? last : first).focus();
}

/** Tab and Shift+Tab wrap inside an open modal dialog instead of leaving it. */
export const dialog: Behaviour = {
  keydown(event) {
    const modal = event.target instanceof Element ? event.target.closest('dialog:modal') : null;
    if (modal) wrapTab(event, modal);
  },
};

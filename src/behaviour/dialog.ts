import type { Behaviour } from './behaviour';

const TABBABLE = 'a[href],button,input,select,textarea,summary,[tabindex]';

export function tabbables(dialog: Element): HTMLElement[] {
  return [...dialog.querySelectorAll<HTMLElement>(TABBABLE)].filter(
    (el) => el.tabIndex >= 0 && !el.matches(':disabled') && el.getClientRects().length > 0,
  );
}

/** Tab and Shift+Tab wrap inside an open modal dialog instead of leaving it. */
export const dialog: Behaviour = {
  keydown(event) {
    if (event.key !== 'Tab' || event.defaultPrevented || !(event.target instanceof Element)) return;
    const modal = event.target.closest('dialog:modal');
    if (!modal) return;
    const items = tabbables(modal);
    const first = items[0];
    const last = items[items.length - 1];
    if (!first || !last) return;
    const leaving = event.shiftKey
      ? event.target === first || event.target === modal
      : event.target === last;
    if (!leaving) return;
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
  },
};

import type { Behaviour } from './behaviour';

/** Menus, popover panels and dialogs. Tooltips and toast stacks time their own motion. */
const MOVES = '[role="menu"][popover], [role="dialog"][popover], dialog';
/** Popovers that grow from their trigger, with the trigger that names them. */
const ANCHORED = [
  ['[role="menu"][popover]', (id: string) => `[popovertarget="${id}"]`],
  ['[role="dialog"][popover]', (id: string) => `[popovertarget="${id}"]`],
  ['[role="tooltip"][popover]', (id: string) => `[aria-describedby~="${id}"]`],
] as const;

const mark = (selector: string, instant: boolean) => {
  for (const el of document.querySelectorAll(selector)) el.toggleAttribute('data-instant', instant);
};

/** Marks which side of its trigger a shown popover sits on, so it grows from that side. */
function placeSide(popover: HTMLElement) {
  const found = ANCHORED.find(([selector]) => popover.matches(selector));
  if (!found || !popover.id) return;
  const trigger = document.querySelector(found[1](CSS.escape(popover.id)));
  if (!trigger) return;
  const box = popover.getBoundingClientRect();
  const at = trigger.getBoundingClientRect();
  const below = box.top >= at.bottom - 1;
  popover.dataset.side = box.left >= at.right - 1 ? 'inline-end' : below ? 'bottom' : 'top';
}

/**
 * Overlay motion: no enter or exit when the keyboard opened or closed it, and growth from the trigger.
 * A key, or a click with detail 0, marks them. Both run before the popover or dialog toggles.
 */
export const motion: Behaviour = {
  click(event) {
    mark(MOVES, event.detail === 0);
  },
  keydown() {
    mark(MOVES, true);
  },
  toggle(event) {
    const target = event.target;
    if (!(target instanceof HTMLElement) || (event as ToggleEvent).newState !== 'open') return;
    requestAnimationFrame(() => {
      placeSide(target);
      requestAnimationFrame(() => {
        if (target.matches(MOVES)) target.removeAttribute('data-instant');
      });
    });
  },
};

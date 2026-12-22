import type { Behaviour } from './behaviour';

/** Menus, popover panels and dialogs. Tooltips and toast stacks time their own motion. */
const MOVES = '[role="menu"][popover], [role="dialog"][popover], dialog';
/** Popovers that grow from their trigger, with the trigger that names them: a button, or the item that opens a submenu. */
const ANCHORED = [
  [
    '[role="menu"][popover]',
    (id: string) => `[popovertarget="${id}"], [role="menuitem"][aria-controls="${id}"]`,
  ],
  ['[role="dialog"][popover]', (id: string) => `[popovertarget="${id}"]`],
  ['[role="tooltip"][popover]', (id: string) => `[aria-describedby~="${id}"]`],
] as const;

const mark = (selector: string, instant: boolean) => {
  for (const el of document.querySelectorAll(selector)) el.toggleAttribute('data-instant', instant);
};

const triggerOf = (popover: HTMLElement) => {
  const found = ANCHORED.find(([selector]) => popover.matches(selector));
  return found && popover.id ? document.querySelector(found[1](CSS.escape(popover.id))) : null;
};

/**
 * Marks the side of its trigger a shown popover sits on, and the trigger edge it lines up with, so it
 * grows from the point where it meets its trigger. A popover with no trigger, such as a context menu at
 * the pointer, keeps its top left corner.
 */
function placeSide(popover: HTMLElement) {
  const trigger = triggerOf(popover);
  if (!trigger) return;
  const box = popover.getBoundingClientRect();
  const at = trigger.getBoundingClientRect();
  const middle = at.left + at.width / 2;
  const beside = box.left > middle ? 'inline-end' : box.right < middle ? 'inline-start' : null;
  const [start, end] = beside
    ? [Math.abs(box.top - at.top), Math.abs(box.bottom - at.bottom)]
    : [Math.abs(box.left - at.left), Math.abs(box.right - at.right)];
  popover.dataset.side = beside ?? (box.top >= at.bottom - 1 ? 'bottom' : 'top');
  popover.dataset.align = end < start ? 'end' : 'start';
}

/** Places each opening popover once layout has put it beside its trigger and before it paints. */
let placer: ResizeObserver | undefined;
const placeOnFirstFrame = (popover: HTMLElement) => {
  placer ??= new ResizeObserver((entries) => {
    for (const { target } of entries) {
      if (!(target instanceof HTMLElement) || !target.matches(':popover-open')) continue;
      placeSide(target);
      placer?.unobserve(target);
    }
  });
  placer.observe(popover);
};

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
  beforetoggle(event) {
    const target = event.target;
    if (target instanceof HTMLElement && event.newState === 'open' && triggerOf(target)) {
      placeOnFirstFrame(target);
    }
  },
  toggle(event) {
    const target = event.target;
    if (!(target instanceof HTMLElement) || (event as ToggleEvent).newState !== 'open') return;
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (target.matches(MOVES)) target.removeAttribute('data-instant');
      });
    });
  },
};

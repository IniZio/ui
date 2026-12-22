import type { Behaviour } from './behaviour';

/** Menus, popover panels and dialogs. Tooltips and toast stacks time their own motion. */
const MOVES = '[role="menu"][popover], [role="dialog"][popover], dialog';
/** Popovers that open from a trigger, with the trigger that names them: a button, or the item that opens a submenu. */
const ANCHORED = [
  [
    '[role="menu"][popover]',
    (id: string) => `[popovertarget="${id}"], [role="menuitem"][aria-controls="${id}"]`,
  ],
  ['[role="dialog"][popover]', (id: string) => `[popovertarget="${id}"]`],
  ['[role="tooltip"][popover]', (id: string) => `[aria-describedby~="${id}"]`],
] as const;

/**
 * Parts whose layout moves after a pointer press on their own control. A press inside one marks it
 * data-moves and unmarks the rest. A key, a click with no pointer, or a resize unmarks them all.
 */
export const LAYOUT = '.os-tabs';

const markLayout = (part: Element | null) => {
  for (const el of document.querySelectorAll('[data-moves]')) {
    if (el !== part) el.removeAttribute('data-moves');
  }
  part?.setAttribute('data-moves', '');
};

/** Unmarks every part when the window resizes, so a layout the width changes lands at once. */
export const watchLayout = () => window.addEventListener('resize', () => markLayout(null));

const mark = (selector: string, instant: boolean) => {
  for (const el of document.querySelectorAll(selector)) el.toggleAttribute('data-instant', instant);
};

const triggerOf = (popover: HTMLElement) => {
  const found = ANCHORED.find(([selector]) => popover.matches(selector));
  return found && popover.id ? document.querySelector(found[1](CSS.escape(popover.id))) : null;
};

/** A menu opened at the pointer over an area with data-context-menu. menu.ts marks its side as it places it. */
const isContextMenu = (popover: HTMLElement) =>
  !!popover.id && !!document.querySelector(`[data-context-menu="${CSS.escape(popover.id)}"]`);

/**
 * Marks the side of its trigger a shown popover sits on, after the browser has placed it, so a menu, a
 * popover panel or a search select slides from that side. A tooltip reads it too.
 */
function placeSide(popover: HTMLElement) {
  const trigger = triggerOf(popover);
  if (!trigger) return;
  const box = popover.getBoundingClientRect();
  const at = trigger.getBoundingClientRect();
  const middle = at.left + at.width / 2;
  let side = box.top >= at.bottom - 1 ? 'bottom' : 'top';
  if (box.left > middle) side = 'inline-end';
  else if (box.right < middle) side = 'inline-start';
  popover.dataset.side = side;
}

/**
 * A slide that started before the popover was placed began from the side the last open left, or from below.
 * It runs again from the side the popover sits on. Nothing runs under reduced motion or from the keyboard.
 */
function restartSlide(popover: HTMLElement) {
  const slide = popover
    .getAnimations()
    .find((a) => a instanceof CSSTransition && a.transitionProperty === 'transform');
  if (!(slide?.effect instanceof KeyframeEffect)) return;
  const style = getComputedStyle(popover);
  const from = `translate(${style.getPropertyValue('--os-slide-x')}, ${style.getPropertyValue('--os-slide-y')})`;
  slide.effect.setKeyframes([{ transform: from }, { transform: 'none' }]);
}

/** Places each opening popover once layout has put it beside its trigger or the pointer, and before it paints. */
let placer: ResizeObserver | undefined;
const placeOnFirstFrame = (popover: HTMLElement) => {
  placer ??= new ResizeObserver((entries) => {
    for (const { target } of entries) {
      if (!(target instanceof HTMLElement) || !target.matches(':popover-open')) continue;
      placeSide(target);
      restartSlide(target);
      placer?.unobserve(target);
    }
  });
  placer.observe(popover);
};

/**
 * Overlay motion: no enter or exit when the keyboard opened or closed it, and the side of the trigger.
 * A key, or a click with detail 0, marks them, and a pointer press clears the mark, as before a right-click.
 * All run before the popover or dialog toggles.
 */
export const motion: Behaviour = {
  pointerdown(event) {
    markLayout(event.target instanceof Element ? event.target.closest(LAYOUT) : null);
  },
  click(event) {
    mark(MOVES, event.detail === 0);
    if (event.detail === 0) markLayout(null);
  },
  keydown() {
    mark(MOVES, true);
    markLayout(null);
  },
  pointerdown() {
    mark(MOVES, false);
  },
  beforetoggle(event) {
    const target = event.target;
    if (
      target instanceof HTMLElement &&
      event.newState === 'open' &&
      (triggerOf(target) || isContextMenu(target))
    ) {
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

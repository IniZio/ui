import type { Behaviour } from './behaviour';

const VIEWPORT = '[popover][data-timeout]';
const TOAST = '.os-toast';

/** One stack's timer. left is what remains of the timeout, from marks the last start. */
type Clock = { id: number; left: number; from: number; hover: boolean; focus: boolean };

const clocks = new WeakMap<Element, Clock>();
const openers = new WeakMap<Element, Element>();

const viewportOf = (target: EventTarget | null) =>
  target instanceof Element ? target.closest<HTMLElement>(VIEWPORT) : null;

function clockOf(stack: HTMLElement): Clock {
  let clock = clocks.get(stack);
  if (!clock) {
    clock = { id: 0, left: 0, from: 0, hover: false, focus: false };
    clocks.set(stack, clock);
  }
  return clock;
}

function run(stack: HTMLElement, clock: Clock) {
  window.clearTimeout(clock.id);
  clock.from = Date.now();
  clock.id = window.setTimeout(() => stack.hidePopover(), clock.left);
}

function hold(stack: HTMLElement, clock: Clock) {
  if (clock.id) clock.left -= Date.now() - clock.from;
  window.clearTimeout(clock.id);
  clock.id = 0;
}

/** Runs the timer while neither the pointer nor focus is inside the stack. */
function settle(stack: HTMLElement) {
  const clock = clockOf(stack);
  const engaged = clock.hover || clock.focus;
  if (!stack.matches(':popover-open') || clock.left <= 0) return;
  if (engaged && clock.id) hold(stack, clock);
  if (!engaged && !clock.id) run(stack, clock);
}

/** The toast that takes focus when this one closes: the one written before it, else the one after. */
function neighbour(toast: HTMLElement) {
  const shown = [...toast.parentElement!.querySelectorAll<HTMLElement>(`${TOAST}:not([hidden])`)];
  const at = shown.indexOf(toast);
  return shown[at - 1] ?? shown[at + 1] ?? null;
}

function dismiss(toast: HTMLElement) {
  const stack = viewportOf(toast);
  if (!stack) return;
  const focused = toast.contains(document.activeElement);
  const keyboard = focused && document.activeElement!.matches(':focus-visible');
  const next = neighbour(toast);
  toast.hidden = true;
  if (next && keyboard) {
    next.tabIndex = -1;
    next.focus();
    return;
  }
  const clock = clockOf(stack);
  clock.focus = false;
  const opener = openers.get(stack);
  if (next) settle(stack);
  else stack.hidePopover();
  if (focused && opener?.isConnected && opener instanceof HTMLElement) opener.focus();
}

const toastOf = (target: EventTarget | null) =>
  target instanceof Element ? target.closest<HTMLElement>(TOAST) : null;

/** Toasts in a popover stack: dismiss timer, pause on hover and focus, close and action buttons. */
export const toast: Behaviour = {
  toggle(event) {
    const stack = viewportOf(event.target);
    if (!stack || event.target !== stack) return;
    const clock = clockOf(stack);
    window.clearTimeout(clock.id);
    clock.id = 0;
    if (event.newState !== 'open') {
      for (const hidden of stack.querySelectorAll<HTMLElement>(`${TOAST}[hidden]`)) {
        hidden.hidden = false;
      }
      return;
    }
    if (document.activeElement) openers.set(stack, document.activeElement);
    clock.left = Number(stack.dataset.timeout) || 0;
    clock.hover = stack.matches(':hover');
    clock.focus = false;
    settle(stack);
  },
  click(event) {
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (target.closest('.os-toast-close, .os-toast-action')) {
      const item = toastOf(target);
      if (item) dismiss(item);
    }
  },
  keydown(event) {
    const item = event.key === 'Escape' ? toastOf(event.target) : null;
    if (item) dismiss(item);
  },
  mouseover(event) {
    const stack = viewportOf(event.target);
    if (!stack) return;
    clockOf(stack).hover = true;
    settle(stack);
  },
  mouseout(event) {
    const stack = viewportOf(event.target);
    if (!stack || stack.contains(event.relatedTarget as Node | null)) return;
    clockOf(stack).hover = false;
    settle(stack);
  },
  focusin(event) {
    const stack = viewportOf(event.target);
    if (!stack) return;
    clockOf(stack).focus = true;
    settle(stack);
  },
  focusout(event) {
    const stack = viewportOf(event.target);
    if (!stack || stack.contains(event.relatedTarget as Node | null)) return;
    clockOf(stack).focus = false;
    settle(stack);
  },
};

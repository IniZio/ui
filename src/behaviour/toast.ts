import type { Behaviour } from './behaviour';

const VIEWPORT = '[popover][data-timeout]';
const TOAST = '.os-toast';
/** A stack the server pushes: it shows itself when a toast arrives in it, and drops toasts that close. */
const PUSHED = '[data-autoshow]';

/** One stack's timer. It runs to the nearest end among its toasts; from marks its last start. */
type Clock = { id: number; from: number; hover: boolean; focus: boolean };

const clocks = new WeakMap<Element, Clock>();
/** What remains of each timed toast's time, as of its stack's last stop. */
const lefts = new WeakMap<Element, number>();
/** Counts each stack's opens, so a close that waited on the exit gives way to a newer open. */
const opens = new WeakMap<Element, number>();
const leaving = new WeakSet<HTMLElement>();
const openers = new WeakMap<Element, Element>();

const viewportOf = (target: EventTarget | null) =>
  target instanceof Element ? target.closest<HTMLElement>(VIEWPORT) : null;

function clockOf(stack: HTMLElement): Clock {
  let clock = clocks.get(stack);
  if (!clock) {
    clock = { id: 0, from: 0, hover: false, focus: false };
    clocks.set(stack, clock);
  }
  return clock;
}

const shownIn = (stack: HTMLElement) => [
  ...stack.querySelectorAll<HTMLElement>(`${TOAST}:not([hidden])`),
];

/** Gives a toast its stack's whole time from now. Zero or no data-timeout means no timer. */
function time(stack: HTMLElement, toast: HTMLElement) {
  const timeout = Number(stack.dataset.timeout) || 0;
  if (timeout > 0) lefts.set(toast, timeout);
  else lefts.delete(toast);
}

function run(stack: HTMLElement, clock: Clock) {
  const waits = shownIn(stack)
    .map((item) => lefts.get(item) ?? 0)
    .filter((left) => left > 0);
  if (!waits.length) return;
  clock.from = Date.now();
  clock.id = window.setTimeout(() => expire(stack), Math.min(...waits));
}

/** Ends the toasts whose time is up. When that is all of them, the stack leaves as one. */
function expire(stack: HTMLElement) {
  const clock = clockOf(stack);
  hold(stack, clock);
  const shown = shownIn(stack);
  const due = shown.filter((item) => (lefts.get(item) ?? 1) <= 0);
  if (due.length === shown.length) {
    leave(stack);
    return;
  }
  for (const item of due) item.hidden = true;
  settle(stack);
}

/** Plays the toasts' exit, then closes the stack, as the React viewport removes them after theirs. */
function leave(stack: HTMLElement) {
  const clock = clockOf(stack);
  window.clearTimeout(clock.id);
  clock.id = 0;
  const open = opens.get(stack);
  for (const item of stack.querySelectorAll(`${TOAST}:not([hidden])`)) {
    item.setAttribute('data-ending-style', '');
  }
  const exits = stack
    .getAnimations({ subtree: true })
    .map((a) => a.finished.catch(() => undefined));
  leaving.add(stack);
  void Promise.all(exits).then(() => {
    if (opens.get(stack) === open) close(stack);
  });
}

/**
 * Ends a stack's exit and closes it. Opening it again mid-exit calls this first. A stack opened by a
 * trigger keeps its closed toasts for the next open; a pushed stack removes them.
 */
function close(stack: HTMLElement) {
  leaving.delete(stack);
  if (stack.matches(':popover-open')) stack.hidePopover();
  const pushed = stack.matches(PUSHED);
  for (const item of stack.querySelectorAll<HTMLElement>(`${TOAST}[hidden], [data-ending-style]`)) {
    if (pushed && item.matches(TOAST)) item.remove();
    else if (item.hidden) item.hidden = false;
    else item.removeAttribute('data-ending-style');
  }
}

function hold(stack: HTMLElement, clock: Clock) {
  if (clock.id) {
    const spent = Date.now() - clock.from;
    for (const item of shownIn(stack)) {
      const left = lefts.get(item);
      if (left !== undefined) lefts.set(item, left - spent);
    }
  }
  window.clearTimeout(clock.id);
  clock.id = 0;
}

/** Runs the timer while neither the pointer nor focus is inside the stack. */
function settle(stack: HTMLElement) {
  const clock = clockOf(stack);
  const engaged = clock.hover || clock.focus;
  if (!stack.matches(':popover-open')) return;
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
  else leave(stack);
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
    if (event.newState !== 'open') return;
    opens.set(stack, (opens.get(stack) ?? 0) + 1);
    for (const ending of stack.querySelectorAll('[data-ending-style]')) {
      ending.removeAttribute('data-ending-style');
    }
    if (document.activeElement) openers.set(stack, document.activeElement);
    for (const item of shownIn(stack)) time(stack, item);
    clock.hover = stack.matches(':hover');
    clock.focus = stack.contains(document.activeElement);
    settle(stack);
  },
  click(event) {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const invoked = target.closest('button')?.popoverTargetElement;
    if (invoked instanceof HTMLElement && leaving.has(invoked)) close(invoked);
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

/**
 * A toast that arrives after load, by any swap or script. In an open stack it gets its own whole
 * time. A pushed stack that is closed, or closing, opens for it.
 */
function arrive(item: HTMLElement) {
  const stack = viewportOf(item);
  if (!stack || item.hidden) return;
  if (stack.matches(':popover-open') && !leaving.has(stack)) {
    const clock = clockOf(stack);
    hold(stack, clock);
    time(stack, item);
    settle(stack);
    return;
  }
  if (!stack.matches(PUSHED)) return;
  if (leaving.has(stack)) close(stack);
  stack.showPopover();
}

/**
 * Shows the toasts already in pushed stacks, then watches the document for added elements. Each
 * added element costs one matches() and, when it is not a toast, one querySelectorAll over its
 * own subtree. Attributes, text and removals are not watched.
 */
export function watchToasts() {
  for (const item of document.querySelectorAll<HTMLElement>(`${PUSHED} ${TOAST}`)) arrive(item);
  new MutationObserver((records) => {
    const added = records.flatMap((record) => [...record.addedNodes]);
    for (const item of added.flatMap(toastsIn)) arrive(item);
  }).observe(document, { childList: true, subtree: true });
}

function toastsIn(node: Node): HTMLElement[] {
  if (!(node instanceof HTMLElement)) return [];
  if (node.matches(TOAST)) return [node];
  return [...node.querySelectorAll<HTMLElement>(TOAST)];
}

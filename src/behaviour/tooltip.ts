import type { Behaviour } from './behaviour';

const TIP = '[role="tooltip"][popover]';
/** Matches the React Tooltip's hover delay, in ms. */
const DELAY = 400;

let pending: ReturnType<typeof setTimeout> | undefined;

function tipOf(trigger: Element | null): HTMLElement | null {
  const id = trigger?.getAttribute('aria-describedby');
  const tip = id ? document.getElementById(id) : null;
  return tip?.matches(TIP) ? tip : null;
}

function triggerOf(target: EventTarget | null): HTMLElement | null {
  if (!(target instanceof Element)) return null;
  const trigger = target.closest<HTMLElement>('[aria-describedby]');
  return tipOf(trigger) ? trigger : null;
}

function show(trigger: HTMLElement) {
  const tip = tipOf(trigger);
  if (tip && !tip.matches(':popover-open')) tip.showPopover({ source: trigger });
}

function hide(trigger: HTMLElement) {
  clearTimeout(pending);
  const tip = tipOf(trigger);
  if (tip?.matches(':popover-open')) tip.hidePopover();
}

const within = (node: EventTarget | null, el: Element | null) =>
  node instanceof Node && el !== null && el.contains(node);

/** A control with aria-describedby naming a role=tooltip popover: shown on hover and keyboard focus. */
export const tooltip: Behaviour = {
  mouseover(event) {
    const trigger = triggerOf(event.target);
    if (!trigger || within(event.relatedTarget, trigger)) return;
    clearTimeout(pending);
    pending = setTimeout(() => show(trigger), DELAY);
  },
  mouseout(event) {
    const trigger = triggerOf(event.target);
    if (!trigger || within(event.relatedTarget, trigger)) return;
    if (within(event.relatedTarget, tipOf(trigger))) return;
    clearTimeout(pending);
    if (document.activeElement !== trigger) hide(trigger);
  },
  focusin(event) {
    const trigger = triggerOf(event.target);
    if (trigger?.matches(':focus-visible')) show(trigger);
  },
  focusout(event) {
    const trigger = triggerOf(event.target);
    if (trigger && !trigger.matches(':hover')) hide(trigger);
  },
  keydown(event) {
    if (event.key !== 'Escape') return;
    for (const tip of document.querySelectorAll<HTMLElement>(`${TIP}:popover-open`))
      tip.hidePopover();
  },
};

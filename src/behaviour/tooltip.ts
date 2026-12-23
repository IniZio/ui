import type { Behaviour } from './behaviour';
import { closingByPointer } from './exit';

const TIP = '[role="tooltip"][popover]';
/** Matches the React Tooltip: the first tooltip waits this long, in ms. */
const DELAY = 600;
/** Matches the React Tooltip: for this long after one closes, the next shows at once, in ms. */
const WARM = 400;

let pending: ReturnType<typeof setTimeout> | undefined;
let closedAt = -Infinity;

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

/** A finger has no hover, so a coarse pointer shows a tooltip only on keyboard focus. */
const COARSE = '(pointer: coarse)';

const warm = () =>
  document.querySelector(`${TIP}:popover-open`) !== null || performance.now() - closedAt < WARM;

/** Shows the trigger's tooltip. now skips the enter and cuts any other tooltip's exit short. */
function show(trigger: HTMLElement, now: boolean) {
  const tip = tipOf(trigger);
  if (!tip || tip.matches(':popover-open')) return;
  if (now) {
    for (const other of document.querySelectorAll<HTMLElement>(TIP)) {
      if (other !== tip) other.getAnimations().forEach((a) => a.finish());
    }
  }
  tip.toggleAttribute('data-instant', now);
  tip.showPopover({ source: trigger });
}

function hide(trigger: HTMLElement, now: boolean) {
  clearTimeout(pending);
  const tip = tipOf(trigger);
  if (!tip?.matches(':popover-open')) return;
  tip.toggleAttribute('data-instant', now);
  if (!now) closingByPointer(tip);
  tip.hidePopover();
  closedAt = performance.now();
}

const within = (node: EventTarget | null, el: Element | null) =>
  node instanceof Node && el !== null && el.contains(node);

/** A control with aria-describedby naming a role=tooltip popover: shown on hover and keyboard focus. Under a coarse pointer, keyboard focus alone shows it. */
export const tooltip: Behaviour = {
  mouseover(event) {
    const trigger = triggerOf(event.target);
    if (!trigger || within(event.relatedTarget, trigger) || matchMedia(COARSE).matches) return;
    clearTimeout(pending);
    if (warm()) show(trigger, true);
    else pending = setTimeout(() => show(trigger, false), DELAY);
  },
  mouseout(event) {
    const tip = event.target instanceof Element ? event.target.closest<HTMLElement>(TIP) : null;
    const owner = tip?.id
      ? document.querySelector<HTMLElement>(`[aria-describedby~="${CSS.escape(tip.id)}"]`)
      : null;
    if (owner && !within(event.relatedTarget, tip) && !within(event.relatedTarget, owner)) {
      if (document.activeElement !== owner) hide(owner, false);
      return;
    }
    const trigger = triggerOf(event.target);
    if (!trigger || within(event.relatedTarget, trigger)) return;
    if (within(event.relatedTarget, tipOf(trigger))) return;
    clearTimeout(pending);
    if (document.activeElement !== trigger) hide(trigger, false);
  },
  focusin(event) {
    const trigger = triggerOf(event.target);
    if (trigger?.matches(':focus-visible')) show(trigger, true);
  },
  focusout(event) {
    const trigger = triggerOf(event.target);
    if (trigger && !trigger.matches(':hover')) hide(trigger, true);
  },
  keydown(event) {
    if (event.key !== 'Escape') return;
    for (const tip of document.querySelectorAll<HTMLElement>(`${TIP}:popover-open`)) {
      tip.setAttribute('data-instant', '');
      tip.hidePopover();
    }
  },
};

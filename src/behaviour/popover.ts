import type { Behaviour } from './behaviour';

const PANEL = '.os-popover-popup[popover]';
const FIRST =
  '[autofocus], a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';

const invokerOf = (panel: HTMLElement) =>
  panel.id
    ? document.querySelector<HTMLElement>(`[popovertarget="${CSS.escape(panel.id)}"]`)
    : null;

/**
 * A popover panel keeps aria-expanded on its invoker in step, and moves focus to its first control
 * when it opens. The platform closes it on Escape or an outside click and returns focus.
 */
export const popover: Behaviour = {
  beforetoggle(event) {
    const panel = event.target;
    if (panel instanceof HTMLElement && panel.matches(PANEL) && event.newState === 'closed')
      invokerOf(panel)?.setAttribute('aria-expanded', 'false');
  },
  toggle(event) {
    const panel = event.target;
    if (!(panel instanceof HTMLElement) || !panel.matches(PANEL)) return;
    const opened = (event as ToggleEvent).newState === 'open';
    invokerOf(panel)?.setAttribute('aria-expanded', String(opened));
    if (!opened || panel.contains(document.activeElement)) return;
    (panel.querySelector<HTMLElement>(FIRST) ?? panel).focus();
  },
};

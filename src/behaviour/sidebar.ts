import type { Behaviour } from './behaviour';

const TOGGLE = '.os-sidebar-toggle';

/**
 * A press on a sidebar group's heading flips aria-expanded and hides or shows the list it controls.
 * aria-controls is the list's id.
 */
export const sidebar: Behaviour = {
  click(event) {
    const toggle =
      event.target instanceof Element ? event.target.closest<HTMLElement>(TOGGLE) : null;
    if (!toggle) return;
    const expanded = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', String(expanded));
    const list = document.getElementById(toggle.getAttribute('aria-controls') ?? '');
    if (list) list.hidden = !expanded;
  },
};

import type { Behaviour } from './behaviour';

const TOGGLE = '.os-group-header-toggle';

/**
 * A press on a group's toggle flips aria-expanded and hides or shows the rows it controls. aria-controls
 * lists their ids.
 */
export const groupHeader: Behaviour = {
  click(event) {
    const toggle =
      event.target instanceof Element ? event.target.closest<HTMLElement>(TOGGLE) : null;
    if (!toggle) return;
    const expanded = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', String(expanded));
    for (const id of (toggle.getAttribute('aria-controls') ?? '').split(/\s+/)) {
      const rows = id ? document.getElementById(id) : null;
      if (rows) rows.hidden = !expanded;
    }
  },
};

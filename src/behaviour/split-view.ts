import type { Behaviour } from './behaviour';

const TOGGLE = '.os-split-view-toggle';

/** A press on the button of a split view's collapsed pane flips aria-expanded. The stylesheet shows or hides the block from it. */
export const splitView: Behaviour = {
  click(event) {
    const toggle =
      event.target instanceof Element ? event.target.closest<HTMLElement>(TOGGLE) : null;
    if (toggle)
      toggle.setAttribute('aria-expanded', String(toggle.getAttribute('aria-expanded') !== 'true'));
  },
};

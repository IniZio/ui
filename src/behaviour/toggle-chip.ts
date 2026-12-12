import type { Behaviour } from './behaviour';

/** A toggle chip flips aria-pressed when it is pressed by pointer, Space or Enter. */
export const toggleChip: Behaviour = {
  click(event) {
    const chip =
      event.target instanceof Element ? event.target.closest('.os-toggle-chips-chip') : null;
    if (!chip || chip.hasAttribute('disabled')) return;
    chip.setAttribute('aria-pressed', String(chip.getAttribute('aria-pressed') !== 'true'));
  },
};

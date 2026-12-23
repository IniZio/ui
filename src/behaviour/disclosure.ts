import type { Behaviour } from './behaviour';
import { fold } from './fold';

/** A pointer press on a Disclosure head opens or closes it at once and tweens its height. A key folds it natively. */
export const disclosure: Behaviour = {
  click(event) {
    const head =
      event.target instanceof Element ? event.target.closest('.os-disclosure-head') : null;
    const details = head?.parentElement;
    if (!(details instanceof HTMLDetailsElement) || !event.detail || event.defaultPrevented) return;
    event.preventDefault();
    fold(details, () => (details.open = !details.open), true);
  },
};

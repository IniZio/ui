import type { Behaviour } from './behaviour';

/** Ctrl or Cmd with Enter submits the form of a composer's text area. A page that handles the key itself prevents the default first. */
export const composer: Behaviour = {
  keydown(event) {
    if (event.key !== 'Enter' || !(event.ctrlKey || event.metaKey)) return;
    if (event.defaultPrevented || event.isComposing) return;
    const target = event.target;
    if (!(target instanceof HTMLTextAreaElement) || !target.classList.contains('os-composer-input'))
      return;
    event.preventDefault();
    target.form?.requestSubmit();
  },
};

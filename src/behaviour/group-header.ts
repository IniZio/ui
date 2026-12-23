import type { Behaviour } from './behaviour';

const TOGGLE = '.os-group-header-toggle';

const ms = (time: string) => parseFloat(time) * (time.trim().endsWith('ms') ? 1 : 1000) || 0;

/**
 * Fades in the rows with the given ids, separated by a space, and settles them 4px, over the fold time
 * on its curve. It also runs a custom property nothing reads: with opacity and translate alone, as a
 * transition, a CSS animation or a script one, WebKit can compute a wrong value on the last millisecond.
 */
export function fadeRowsIn(ids: string): void {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (const id of ids.split(/\s+/)) {
    const row = id ? document.getElementById(id) : null;
    if (!row) continue;
    const style = getComputedStyle(row);
    const easing = style.getPropertyValue('--os-ease-out').trim() || 'ease-out';
    row.animate(
      [
        { opacity: 0, translate: '0 -4px', easing, '--os-rows-in': '1' },
        { opacity: 1, translate: '0 0', '--os-rows-in': '1' },
      ],
      { duration: ms(style.getPropertyValue('--os-dur-fold')) },
    );
  }
}

/**
 * A press on a group's toggle flips aria-expanded and hides or shows the rows it controls. aria-controls
 * lists their ids. Rows a pointer press shows fade in.
 */
export const groupHeader: Behaviour = {
  click(event) {
    const toggle =
      event.target instanceof Element ? event.target.closest<HTMLElement>(TOGGLE) : null;
    if (!toggle) return;
    const expanded = toggle.getAttribute('aria-expanded') !== 'true';
    const ids = toggle.getAttribute('aria-controls') ?? '';
    toggle.setAttribute('aria-expanded', String(expanded));
    for (const id of ids.split(/\s+/)) {
      const rows = id ? document.getElementById(id) : null;
      if (rows) rows.hidden = !expanded;
    }
    if (expanded && toggle.closest('[data-moves]')) fadeRowsIn(ids);
  },
};

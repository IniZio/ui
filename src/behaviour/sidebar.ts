import type { Behaviour } from './behaviour';
import { fold } from './fold';
import { sidebarDrop } from './sidebar-drop';
import { sidebarKeys } from './sidebar-keys';

const TOGGLE = '.os-sidebar-toggle, .os-sidebar-disclosure';
const NAMED = '.os-sidebar-link, .os-sidebar-label, .os-sidebar-toggle';

/** The title this module set on each row, so one the page set itself is never touched. */
const given = new WeakMap<HTMLElement, string>();

/**
 * Gives a row the full name as a native title while its text is cut short by the row's width, and
 * takes that title off again once the text fits. A title the page set itself stays. Text drawn out of
 * sight, as the rail does, is not cut, because the rail names a link with its tooltip.
 */
function titleWhenCut(row: HTMLElement, text: HTMLElement) {
  const ours = given.get(row);
  if (row.title !== '' && row.title !== ours) return;
  if (text.offsetWidth > 1 && text.scrollWidth > text.clientWidth) {
    row.title = text.textContent ?? '';
    given.set(row, row.title);
  } else if (ours !== undefined) {
    row.removeAttribute('title');
    given.delete(row);
  }
}

/**
 * A press on a sidebar group's heading, or on a branch's chevron, flips aria-expanded and hides or
 * shows the list it controls, which tweens its height after a pointer press. aria-controls is the list's id. A name cut short by its row gets the full name as a title on hover.
 * The keys of a focused row are those of sidebarKeys. */
export const sidebar: Behaviour = {
  ...sidebarDrop,
  click(event) {
    const toggle =
      event.target instanceof Element ? event.target.closest<HTMLElement>(TOGGLE) : null;
    if (!toggle) return;
    const expanded = toggle.getAttribute('aria-expanded') !== 'true';
    const list = document.getElementById(toggle.getAttribute('aria-controls') ?? '');
    const flip = () => {
      toggle.setAttribute('aria-expanded', String(expanded));
      if (!list) return;
      list.hidden = !expanded;
      list.inert = !expanded;
    };
    if (list) fold(list, flip, event.detail > 0);
    else flip();
  },
  keydown(event) {
    const nav = event.target instanceof Element ? event.target.closest('.os-sidebar') : null;
    if (nav) sidebarKeys(event, nav);
  },
  mouseover(event) {
    const row = event.target instanceof Element ? event.target.closest<HTMLElement>(NAMED) : null;
    if (row) titleWhenCut(row, row.querySelector<HTMLElement>('.os-sidebar-text') ?? row);
  },
};

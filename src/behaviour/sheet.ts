import type { Behaviour } from './behaviour';
import { wrapTab } from './dialog';

/** The width below which menus and popover panels are bottom sheets over a scrim, as in the React components. */
export const NARROW = '(width < 640px)';
const SHEET =
  '[role="menu"][popover]:popover-open, .os-popover-popup[popover]:popover-open, .os-filter-bar-sheet:popover-open, .os-search-select-popup[popover]:popover-open';
const SUBMENU = '[role="menu"][data-submenu]';
const PANEL = '.os-popover-popup[popover]:popover-open';

export const isNarrow = () => matchMedia(NARROW).matches;
const openSheets = () => [...document.querySelectorAll<HTMLElement>(SHEET)];
const invokerOf = (sheet: HTMLElement) =>
  sheet.id
    ? document.querySelector<HTMLElement>(
        `[popovertarget="${CSS.escape(sheet.id)}"], [aria-controls="${CSS.escape(sheet.id)}"]`,
      )
    : null;

/** The sheets a scrim tap found open, kept from its pointerdown until the sheets have closed. */
let tapped: HTMLElement[] = [];

/** The scrim takes the tap: the click it makes never reaches the page under it. */
function swallow(event: MouseEvent) {
  event.preventDefault();
  event.stopImmediatePropagation();
}

/** The open submenu no other open submenu sits on: the top sheet. */
const topSubmenu = (sheets: HTMLElement[]) =>
  sheets
    .filter((sheet) => sheet.matches(SUBMENU))
    .find(
      (sub) => !sheets.some((other) => other !== sub && invokerOf(other)?.closest(SUBMENU) === sub),
    );

/**
 * Menus, popover panels and the filter bar's sheet on a phone. A tap on the scrim closes the top sheet only, puts focus back
 * on what opened it, and does not click the page under it. The platform's light dismiss closes the
 * whole stack, so the sheets under a submenu open again at once. Tab stays inside a popover panel.
 */
export const sheet: Behaviour = {
  pointerdown(event) {
    document.removeEventListener('click', swallow, true);
    tapped = [];
    if (!isNarrow() || !(event.target instanceof Node)) return;
    const target = event.target;
    const open = openSheets();
    if (open.length === 0 || open.some((s) => s.contains(target))) return;
    tapped = open;
    document.addEventListener('click', swallow, { capture: true, once: true });
  },
  toggle(event) {
    const closed = event.target;
    if (!(closed instanceof HTMLElement) || (event as ToggleEvent).newState !== 'closed') return;
    if (!tapped.includes(closed) || openSheets().length > 0) return;
    const top = topSubmenu(tapped);
    const under = top ? tapped.filter((s) => s !== top) : [];
    tapped = [];
    for (const sheet of under) {
      const invoker = invokerOf(sheet);
      // Focus first, so the platform returns focus there when Escape closes the sheet again.
      invoker?.focus();
      sheet.setAttribute('data-instant', '');
      sheet.showPopover({ source: invoker ?? undefined });
    }
    (top ? invokerOf(top) : invokerOf(closed))?.focus();
  },
  keydown(event) {
    if (!isNarrow()) return;
    const panel = event.target instanceof Element ? event.target.closest(PANEL) : null;
    if (panel) wrapTab(event, panel);
  },
};

let attached = 0;
const onPointerDown = (event: PointerEvent) => sheet.pointerdown?.(event);
const onToggle = (event: Event) => sheet.toggle?.(event as ToggleEvent);

/**
 * Starts the scrim tap rule for a React component that opens a native sheet, where the document-level
 * os.js is not loaded. It returns the call that stops it. Under os.js too, the rule runs twice and
 * ends in the same state.
 */
export function attachSheet(): () => void {
  if (attached++ === 0) {
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('toggle', onToggle, true);
  }
  return () => {
    if (--attached > 0) return;
    document.removeEventListener('pointerdown', onPointerDown);
    document.removeEventListener('toggle', onToggle, true);
  };
}

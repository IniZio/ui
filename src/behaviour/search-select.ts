import type { Behaviour } from './behaviour';
import { isNarrow } from './sheet';

const POPUP = '.os-search-select-popup[popover]';
const ITEM = '.os-search-select-item';
const FIELD = '.os-search-select-search input';
const LIST = '.os-search-select-list';
const OFF = '[aria-disabled="true"], :disabled';
const MOVES = new Set(['ArrowDown', 'ArrowUp', 'Home', 'End']);

let serial = 0;
const watchers = new WeakMap<HTMLElement, MutationObserver>();

const popupOf = (node: EventTarget | null) =>
  node instanceof Element ? node.closest<HTMLElement>(POPUP) : null;
const rowOf = (node: EventTarget | null) =>
  node instanceof Element ? node.closest<HTMLElement>(ITEM) : null;
const rowsOf = (popup: Element) => [...popup.querySelectorAll<HTMLElement>(ITEM)];
const highlightedOf = (popup: Element) =>
  popup.querySelector<HTMLElement>(`${ITEM}[data-highlighted]`);
const isOff = (row: Element) => row.matches(OFF);
const invokerOf = (popup: HTMLElement) =>
  popup.id
    ? document.querySelector<HTMLElement>(`[popovertarget="${CSS.escape(popup.id)}"]`)
    : null;

/** The search field, or the list when there is none: the element that holds aria-activedescendant. */
const ownerOf = (popup: Element) =>
  popup.querySelector<HTMLElement>(FIELD) ?? popup.querySelector<HTMLElement>(LIST);

/** Highlights one row, or none, and points the owner at it. A row with no id gets one. */
function highlight(popup: HTMLElement, row: HTMLElement | null | undefined) {
  for (const old of popup.querySelectorAll('[data-highlighted]')) {
    old.removeAttribute('data-highlighted');
  }
  const owner = ownerOf(popup);
  if (!row) {
    owner?.removeAttribute('aria-activedescendant');
    return;
  }
  row.id ||= `os-search-select-row-${++serial}`;
  row.setAttribute('data-highlighted', '');
  owner?.setAttribute('aria-activedescendant', row.id);
  row.scrollIntoView({ block: 'nearest' });
}

/** The row a key lands on. Past either end it wraps; with nothing highlighted ArrowUp lands on the last. */
function landing(rows: HTMLElement[], from: number, key: string) {
  const last = rows.length - 1;
  if (key === 'Home') return rows[0];
  if (key === 'End') return rows[last];
  if (key === 'ArrowDown') return rows[from < 0 || from === last ? 0 : from + 1];
  return rows[from <= 0 ? last : from - 1];
}

/** Focus goes to the search field, or the list. On a phone it stays where it is so the keyboard does not rise, unless asked. */
function focusIn(popup: HTMLElement, asked = false) {
  if (isNarrow() && !asked) return;
  (ownerOf(popup) ?? popup).focus({ preventScroll: true });
}

function close(popup: HTMLElement) {
  if (popup.matches(':popover-open')) popup.hidePopover();
  invokerOf(popup)?.focus();
}

function onPopupKey(event: KeyboardEvent, popup: HTMLElement) {
  const target = event.target;
  const drives =
    target === popup || (target instanceof Element && target.matches(`${FIELD}, ${LIST}`));
  if (event.defaultPrevented || !drives) return;
  if (event.key === 'Tab' && event.shiftKey && target === ownerOf(popup)) {
    event.preventDefault();
    close(popup);
    return;
  }
  if (event.key === 'Enter') {
    event.preventDefault();
    const row = highlightedOf(popup);
    if (row && !isOff(row)) row.click();
    return;
  }
  const rows = rowsOf(popup);
  if (!MOVES.has(event.key) || rows.length === 0) return;
  event.preventDefault();
  const current = highlightedOf(popup);
  highlight(popup, landing(rows, current ? rows.indexOf(current) : -1, event.key));
}

/** ArrowDown and ArrowUp on the trigger open the list, as Enter and Space do through popovertarget, or move into an open one. */
function onTrigger(event: KeyboardEvent, trigger: HTMLButtonElement) {
  const popup = trigger.popoverTargetElement;
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
  if (!(popup instanceof HTMLElement) || !popup.matches(POPUP)) return;
  event.preventDefault();
  if (popup.matches(':popover-open')) focusIn(popup, true);
  else popup.showPopover({ source: trigger });
}

/** Whether a change added or removed rows, or a block that holds them. */
const swapsRows = (records: MutationRecord[]) =>
  records.some((record) =>
    [...record.addedNodes, ...record.removedNodes].some(
      (node) =>
        node instanceof Element && (node.matches(ITEM) || node.querySelector(ITEM) !== null),
    ),
  );

/** The product replaced rows, or the content around them: the first enabled row takes the highlight, and focus stays in. */
function onSwap(popup: HTMLElement, records: MutationRecord[]) {
  if (!popup.matches(':popover-open')) return;
  if (swapsRows(records))
    highlight(
      popup,
      rowsOf(popup).find((row) => !isOff(row)),
    );
  if (!popup.contains(document.activeElement)) focusIn(popup);
}

function onOpen(popup: HTMLElement) {
  focusIn(popup);
  highlight(
    popup,
    rowsOf(popup).find((row) => row.getAttribute('aria-selected') === 'true'),
  );
  watchers.get(popup)?.disconnect();
  const watcher = new MutationObserver((records) => onSwap(popup, records));
  watcher.observe(popup, { childList: true, subtree: true });
  watchers.set(popup, watcher);
}

function onClose(popup: HTMLElement, invoker: HTMLElement | null) {
  watchers.get(popup)?.disconnect();
  highlight(popup, null);
  const active = document.activeElement;
  if (!active || active === document.body || popup.contains(active)) invoker?.focus();
}

/**
 * A popover with a search field above a list of rows, opened by a button with popovertarget. The
 * highlight is data-highlighted on a row and aria-activedescendant on the search field, or on the list
 * when there is no field. ArrowDown and ArrowUp move it and wrap, Home and End jump, Enter clicks the
 * highlighted row, and a click on a row closes the popover. Escape closes it. Focus goes back to the
 * button. Shift+Tab from the search field, or the list when there is none, closes it onto the button.
 * Focus moved outside, as by Tab, closes it and stays there. The product filters and fetches. It may replace the rows, or the whole content, while the
 * popover is open: the first enabled row is then highlighted.
 */
export const searchSelect: Behaviour = {
  keydown(event) {
    const popup = popupOf(event.target);
    if (popup) onPopupKey(event, popup);
    else if (event.target instanceof HTMLButtonElement) onTrigger(event, event.target);
  },
  beforetoggle(event) {
    const popup = event.target;
    if (popup instanceof HTMLElement && popup.matches(POPUP) && event.newState === 'closed')
      invokerOf(popup)?.setAttribute('aria-expanded', 'false');
  },
  toggle(event) {
    const popup = event.target;
    if (!(popup instanceof HTMLElement) || !popup.matches(POPUP)) return;
    const opened = (event as ToggleEvent).newState === 'open';
    const invoker = invokerOf(popup);
    invoker?.setAttribute('aria-expanded', String(opened));
    if (opened) onOpen(popup);
    else onClose(popup, invoker);
  },
  click(event) {
    const row = rowOf(event.target);
    const popup = popupOf(row);
    if (!row || !popup) return;
    if (isOff(row)) {
      event.preventDefault();
      event.stopImmediatePropagation();
    } else close(popup);
  },
  focusout(event) {
    const popup = popupOf(event.target);
    const next = event.relatedTarget;
    if (popup && next instanceof Node && !popup.contains(next) && popup.matches(':popover-open'))
      popup.hidePopover();
  },
  mouseover(event) {
    const row = rowOf(event.target);
    const popup = popupOf(row);
    if (row && popup && !isOff(row) && !row.hasAttribute('data-highlighted')) highlight(popup, row);
  },
};

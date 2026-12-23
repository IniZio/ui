import { treeKey, typeAhead, type TreeRow } from './tree';

/** The rows a key can stand on: a link or a link-looking button, and the retry button of a failed branch. */
const ROW = '.os-sidebar-link, .os-sidebar-retry';
const NEST = '.os-sidebar-nest';
const DISCLOSURE = ':scope > .os-sidebar-disclosure';

/** Letters typed within this many milliseconds of the last one grow the same word. */
const WORD_MS = 700;

const ARROWS = new Set(['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'Home', 'End']);

/** What has been typed in each sidebar, and when the last letter came. */
const typed = new WeakMap<Element, { text: string; at: number }>();

/** A row or chevron the page shows now: not under a hidden list, even one still folding away, and not drawn away in the rail. */
const shows = (element: Element) =>
  element.getClientRects().length > 0 && !element.parentElement?.closest('[hidden]');

export function chevronOf(row: HTMLElement): HTMLElement | null {
  const chevron = row.closest('li')?.querySelector<HTMLElement>(DISCLOSURE);
  return chevron && shows(chevron) ? chevron : null;
}

/** The part of a row the tree keys read: how deep it stands, whether it is open, and its label. */
function rowOf(row: HTMLElement): TreeRow {
  let level = 1;
  for (let nest = row.closest(NEST); nest; nest = nest.parentElement?.closest(NEST) ?? null)
    level++;
  const chevron = chevronOf(row);
  return {
    level,
    expanded: chevron ? chevron.getAttribute('aria-expanded') === 'true' : undefined,
    text: row.querySelector('.os-sidebar-text')?.textContent ?? '',
  };
}

function focusRow(row: HTMLElement) {
  row.focus({ preventScroll: true });
  row.scrollIntoView({ block: 'nearest' });
}

/** Left and Right swap where the text runs right to left. */
function leftToRight(key: string, row: HTMLElement): string {
  if (key !== 'ArrowLeft' && key !== 'ArrowRight') return key;
  if (getComputedStyle(row).direction !== 'rtl') return key;
  return key === 'ArrowLeft' ? 'ArrowRight' : 'ArrowLeft';
}

/** The word a letter makes, or undefined when the key is not part of type-ahead. */
function wordFor(event: KeyboardEvent, nav: Element): { text: string; live: boolean } | undefined {
  if (event.ctrlKey || event.altKey || event.metaKey || event.key.length !== 1) return undefined;
  const last = typed.get(nav);
  const live = last !== undefined && event.timeStamp - last.at <= WORD_MS;
  if (event.key.trim() === '' && !live) return undefined;
  return { text: (live ? last.text : '') + event.key, live };
}

/** What an arrow, Home or End does to the row at, which is rows[at] in the order shown. */
function moveBy(event: KeyboardEvent, rows: HTMLElement[], at: number): boolean {
  const target = rows[at];
  if (!target) return false;
  const { altKey, ctrlKey, metaKey } = event;
  const key = leftToRight(event.key, target);
  const action = treeKey({ key, altKey, ctrlKey, metaKey }, rows.map(rowOf), at);
  if (!action) return false;
  if (action.type === 'expand' || action.type === 'collapse') chevronOf(target)?.click();
  else if (action.type === 'focus') focusRow(rows[action.to] ?? target);
  return true;
}

/** What a letter does to the row at: moves to the next row that starts with the word typed so far. */
function typeTo(event: KeyboardEvent, nav: Element, rows: HTMLElement[], at: number): boolean {
  const word = wordFor(event, nav);
  if (!word) return false;
  typed.set(nav, { text: word.text, at: event.timeStamp });
  const to = rows[typeAhead(rows.map(rowOf), at, word.text, word.live ? 0 : 1)];
  if (to) focusRow(to);
  return true;
}

/**
 * The keys of a sidebar's rows, for React and for plain HTML alike. They act when the focused row
 * itself is the target, never a chevron, a more button or a menu item. Down and Up step over the rows
 * that show, across groups and nests, Home and End go to the ends, Right opens a closed branch or
 * enters an open one, Left closes an open branch or climbs to its parent, and letters move to the next
 * row whose label starts with them. Opening and closing press the branch's chevron, so state held by
 * the caller stays theirs. Links stay in the tab order.
 */
export function sidebarKeys(event: KeyboardEvent, nav: Element): void {
  const target = event.target;
  if (event.defaultPrevented || event.isComposing) return;
  if (!(target instanceof HTMLElement) || !target.matches(ROW) || !nav.contains(target)) return;
  if (document.querySelector('[role="menu"]:popover-open')) return;
  const rows = [...nav.querySelectorAll<HTMLElement>(ROW)].filter(shows);
  const at = rows.indexOf(target);
  if (at < 0) return;
  const handled = ARROWS.has(event.key) ? moveBy(event, rows, at) : typeTo(event, nav, rows, at);
  if (handled) event.preventDefault();
}

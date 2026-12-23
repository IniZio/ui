import type { Behaviour } from './behaviour';
import { fold } from './fold';

/** What the key model reads of one visible row. expanded is undefined for a leaf. */
export type TreeRow = { level: number; expanded: boolean | undefined; text: string };

/** What a key does on the focused row. */
export type TreeAction =
  | { type: 'focus'; to: number }
  | { type: 'expand' }
  | { type: 'collapse' }
  | { type: 'toggle' }
  | { type: 'select'; toggle: boolean }
  | { type: 'activate' };

type Keys = Pick<KeyboardEvent, 'key' | 'altKey' | 'ctrlKey' | 'metaKey'>;

/** The nearest row above at whose level is lower, or at itself on the top level. */
function parentOf(rows: readonly TreeRow[], at: number): number {
  const level = rows[at]?.level ?? 1;
  for (let i = at - 1; i >= 0; i--) if ((rows[i]?.level ?? 1) < level) return i;
  return at;
}

/**
 * The next row after at, round the end, whose text starts with what was typed. From 0 the search
 * begins at the row at itself, so a word that grows keeps the row it already matches.
 */
export function typeAhead(
  rows: readonly TreeRow[],
  at: number,
  typed: string,
  from: 0 | 1 = 1,
): number {
  const want = typed.toLocaleLowerCase();
  for (let step = from; step < rows.length + from; step++) {
    const i = (at + step) % rows.length;
    if (rows[i]?.text.trim().toLocaleLowerCase().startsWith(want)) return i;
  }
  return at;
}

/** Right opens a closed branch or moves into an open one; Left closes an open branch or climbs. */
function across(right: boolean, rows: readonly TreeRow[], at: number, row: TreeRow): TreeAction {
  if (right && row.expanded === false) return { type: 'expand' };
  if (!right && row.expanded) return { type: 'collapse' };
  if (!right) return { type: 'focus', to: parentOf(rows, at) };
  const into = row.expanded && (rows[at + 1]?.level ?? 0) > row.level;
  return { type: 'focus', to: into ? at + 1 : at };
}

/**
 * The WAI-ARIA tree keys on the visible row at. Down and Up step, Home and End go to the ends, Right
 * opens a closed branch or moves into an open one, Left closes an open branch or climbs to the parent,
 * Enter toggles a branch and activates a leaf, Space selects the row and toggles a branch, and a
 * printable letter moves to the next row that starts with it.
 */
export function treeKey(event: Keys, rows: readonly TreeRow[], at: number): TreeAction | undefined {
  const row = rows[at];
  if (!row || event.altKey || event.ctrlKey || event.metaKey) return undefined;
  const last = rows.length - 1;
  switch (event.key) {
    case 'ArrowDown':
      return { type: 'focus', to: Math.min(at + 1, last) };
    case 'ArrowUp':
      return { type: 'focus', to: Math.max(at - 1, 0) };
    case 'Home':
      return { type: 'focus', to: 0 };
    case 'End':
      return { type: 'focus', to: last };
    case 'ArrowRight':
    case 'ArrowLeft':
      return across(event.key === 'ArrowRight', rows, at, row);
    case 'Enter':
      return row.expanded === undefined ? { type: 'activate' } : { type: 'toggle' };
    case ' ':
      return { type: 'select', toggle: row.expanded !== undefined };
    default:
      return event.key.length === 1 && event.key.trim() !== ''
        ? { type: 'focus', to: typeAhead(rows, at, event.key) }
        : undefined;
  }
}

export const TREE_ITEM = '[role="treeitem"]';

/** The treeitems of a tree that show now, in order: none inside a folded group. */
export const visibleItems = (tree: Element): HTMLElement[] =>
  [...tree.querySelectorAll<HTMLElement>(TREE_ITEM)].filter(
    (item) => !item.parentElement?.closest('[role="group"][hidden]'),
  );

export function rowOf(item: Element): TreeRow {
  const expanded = item.getAttribute('aria-expanded');
  return {
    level: Number(item.getAttribute('aria-level') ?? 1),
    expanded: expanded === null ? undefined : expanded === 'true',
    text: item.querySelector('.os-tree-text')?.textContent ?? '',
  };
}

const TREE = '.os-tree';

function itemOf(event: Event) {
  const element = event.target instanceof Element ? event.target : null;
  const item = element?.closest<HTMLElement>(TREE_ITEM);
  const tree = item?.closest(TREE);
  return item && tree ? { item, tree, element } : null;
}

function focusItem(tree: Element, item: HTMLElement) {
  for (const other of tree.querySelectorAll<HTMLElement>(TREE_ITEM))
    other.tabIndex = other === item ? 0 : -1;
  item.focus();
}

/** Opens or closes a branch at once, and tweens its group's height after a pointer press. */
function setExpanded(item: HTMLElement, expanded: boolean, pointer = false) {
  const group = item.querySelector<HTMLElement>(':scope > [role="group"]');
  const flip = () => {
    item.setAttribute('aria-expanded', String(expanded));
    if (group) group.hidden = !expanded;
  };
  if (group) fold(group, flip, pointer);
  else flip();
}

const toggle = (item: HTMLElement, pointer = false) =>
  setExpanded(item, item.getAttribute('aria-expanded') !== 'true', pointer);

function select(tree: Element, item: HTMLElement) {
  for (const other of tree.querySelectorAll(TREE_ITEM))
    other.setAttribute('aria-selected', String(other === item));
}

const activate = (item: HTMLElement) =>
  item.dispatchEvent(new CustomEvent('os-activate', { bubbles: true }));

/**
 * Plain-HTML trees: the keys of treeKey, a click to select and focus a row and toggle a branch, a click
 * on the chevron to toggle a branch alone, and Enter on a leaf or a double click to send a bubbling
 * os-activate event from the treeitem.
 */
export const tree: Behaviour = {
  click(event) {
    const at = itemOf(event);
    if (!at || event.defaultPrevented) return;
    focusItem(at.tree, at.item);
    const branch = at.item.hasAttribute('aria-expanded');
    const pointer = event.detail > 0;
    if (branch && at.element?.closest('.os-tree-chevron')) return toggle(at.item, pointer);
    if (event.detail === 2) return activate(at.item);
    select(at.tree, at.item);
    if (branch) toggle(at.item, pointer);
  },
  keydown(event) {
    const at = itemOf(event);
    if (!at || event.defaultPrevented || event.target !== at.item) return;
    const items = visibleItems(at.tree);
    const action = treeKey(event, items.map(rowOf), items.indexOf(at.item));
    if (!action) return;
    event.preventDefault();
    if (action.type === 'expand') return setExpanded(at.item, true);
    if (action.type === 'collapse') return setExpanded(at.item, false);
    if (action.type === 'toggle') return toggle(at.item);
    if (action.type === 'select') {
      select(at.tree, at.item);
      if (action.toggle) toggle(at.item);
      return;
    }
    if (action.type === 'activate') return activate(at.item);
    const to = items[action.to];
    if (to) focusItem(at.tree, to);
  },
};

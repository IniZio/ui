/** Which items of a selection are selected, and the item a Shift range starts from. */
export type SelectionState<T> = {
  selected: ReadonlySet<T>;
  /** The last item picked without Shift. A Shift pick selects from here to the item picked. */
  anchor: T | undefined;
};

/**
 * What a person did. pick is a click or an arrow key on an item: alone it selects that item only,
 * with toggle (Cmd or Ctrl, Space) it adds or drops the item, and with extend (Shift) it selects the
 * range from the anchor, added to the rest when toggle is held too.
 */
export type SelectionGesture<T> =
  | { type: 'pick'; item: T; toggle?: boolean; extend?: boolean }
  | { type: 'all' }
  | { type: 'none' };

function range<T>(items: readonly T[], from: T | undefined, to: T): T[] {
  const end = items.indexOf(to);
  const start = from === undefined ? -1 : items.indexOf(from);
  if (start < 0) return [to];
  return items.slice(Math.min(start, end), Math.max(start, end) + 1);
}

/**
 * Where a Shift range starts when no item has been picked yet but the product handed over a selection,
 * from a URL say: the first selected item in the order shown. Undefined when nothing selected shows.
 */
export function seedAnchor<T>(items: readonly T[], selected: ReadonlySet<T>): T | undefined {
  return items.find((item) => selected.has(item));
}

/** The state after a gesture, over the items in the order they show. */
export function nextSelection<T>(
  items: readonly T[],
  state: SelectionState<T>,
  gesture: SelectionGesture<T>,
): SelectionState<T> {
  if (gesture.type === 'all') return { ...state, selected: new Set(items) };
  if (gesture.type === 'none') return { ...state, selected: new Set() };
  const { item, toggle, extend } = gesture;
  if (extend) {
    const from = state.anchor ?? seedAnchor(items, state.selected);
    const span = range(items, from, item);
    const selected = toggle ? new Set([...state.selected, ...span]) : new Set(span);
    return { selected, anchor: from ?? item };
  }
  if (!toggle) return { selected: new Set([item]), anchor: item };
  const selected = new Set(state.selected);
  if (selected.has(item)) selected.delete(item);
  else selected.add(item);
  return { selected, anchor: item };
}

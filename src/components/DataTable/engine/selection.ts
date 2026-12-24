import type { KnownGroup } from './model.ts';
import type { FilterGroup, GroupValue, RowSelection, SelectionScope } from './types.ts';

/** What a checkbox over several rows shows. */
export type Mark = 'all' | 'some' | 'none';

export const NO_SELECTION: RowSelection = { mode: 'include', ids: [] };

const isWhole = (scope: SelectionScope) => scope.filter.rules.length === 0 && scope.search === '';

const sameScope = (a: SelectionScope, b: SelectionScope) =>
  JSON.stringify([a.filter, a.search]) === JSON.stringify([b.filter, b.search]);

/** How many rows are selected, loaded or not. */
export function selectedCount(selection: RowSelection): number {
  return selection.mode === 'include'
    ? selection.ids.length
    : Math.max(0, selection.count - selection.ids.length);
}

/** Whether a row is selected, for a selection whose ids are in a set. */
export const isSelected = (selection: RowSelection, ids: ReadonlySet<string>, id: string) =>
  ids.has(id) === (selection.mode === 'include');

/** Selects or clears rows by id, and leaves the rest as they are. */
export function setSelected(
  selection: RowSelection,
  changed: readonly string[],
  on: boolean,
): RowSelection {
  const ids = new Set(selection.ids);
  const listed = on === (selection.mode === 'include');
  for (const id of changed) {
    if (listed) ids.add(id);
    else ids.delete(id);
  }
  return { ...selection, ids: [...ids] };
}

/** Every row the filter and the search leave, whether it is loaded or not. */
export const selectAll = (scope: SelectionScope, count: number): RowSelection => ({
  mode: 'exclude',
  ids: [],
  scope,
  count,
});

/**
 * The selection after the filter or the search changed. A list of ids stays, and so does a select
 * all of the whole table. A select all of a filtered result is cleared: it named the rows of a result
 * that is gone, and what it holds could no longer be shown.
 */
export function afterScopeChange(selection: RowSelection, scope: SelectionScope): RowSelection {
  if (selection.mode === 'include') return selection;
  if (isWhole(selection.scope) || sameScope(selection.scope, scope)) return selection;
  return NO_SELECTION;
}

/** What the checkbox over a set of rows shows. */
export function mark(selected: number, of: number): Mark {
  if (selected <= 0) return 'none';
  return selected >= of ? 'all' : 'some';
}

/** Whether a select all covers less than the table: it was made over a filter. */
export const isPartial = (selection: RowSelection) =>
  selection.mode === 'exclude' && !isWhole(selection.scope);

export const scopeOf = (filter: FilterGroup, search: string): SelectionScope => ({
  filter,
  search: search.trim(),
});

const inside = (path: readonly GroupValue[], group: readonly GroupValue[]) =>
  group.every((value, at) => path[at] === value);

/**
 * What a group's checkbox shows when its rows are not all loaded. It reads the groups whose rows are
 * known. some stands also for a selection made elsewhere that no known group holds, since it may be here.
 */
export function groupMarks(
  selection: RowSelection,
  known: readonly KnownGroup[],
): (path: readonly GroupValue[], count: number) => Mark {
  const ids = new Set(selection.ids);
  const listed = known.map((group) => ({ ...group, hits: group.ids.filter((id) => ids.has(id)) }));
  const placed = new Set(listed.flatMap((group) => group.hits));
  const flip: Record<Mark, Mark> = { all: 'none', none: 'all', some: 'some' };

  const hitsUnder = (path: readonly GroupValue[], count: number): Mark => {
    const under = listed.filter((group) => inside(group.path, path));
    const hits = new Set(under.flatMap((group) => group.hits)).size;
    if (hits > 0 || under.some((group) => group.whole && group.path.length === path.length))
      return mark(hits, count);
    return [...ids].every((id) => placed.has(id)) ? 'none' : 'some';
  };
  return (path, count) => {
    const over = listed.find(
      (group) =>
        group.whole &&
        inside(path, group.path) &&
        mark(group.hits.length, group.ids.length) !== 'some',
    );
    const found = over ? mark(over.hits.length, over.ids.length) : hitsUnder(path, count);
    return selection.mode === 'include' ? found : flip[found];
  };
}

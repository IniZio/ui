import { NO_LAYOUT } from './columns.ts';
import { NO_SELECTION } from './selection.ts';
import type { DataTableState, FilterGroup, FilterRule, SortRule } from './types.ts';

export const NO_FILTER: FilterGroup = { match: 'all', rules: [] };

export const EMPTY_STATE: DataTableState = {
  sort: [],
  filter: NO_FILTER,
  search: '',
  groupBy: [],
  expanded: [],
  details: [],
  columns: NO_LAYOUT,
  selection: NO_SELECTION,
  page: 0,
};

/** The sort after a press on a column: ascending, descending, then none. add keeps the other rules. */
export function nextSort(sort: readonly SortRule[], column: string, add: boolean): SortRule[] {
  const now = sort.find((rule) => rule.column === column);
  const rest = sort.filter((rule) => rule.column !== column);
  if (now?.direction === 'descending') return add ? rest : [];
  if (now) {
    const turned: SortRule = { column, direction: 'descending' };
    return add ? sort.map((rule) => (rule === now ? turned : rule)) : [turned];
  }
  return [...(add ? rest : []), { column, direction: 'ascending' }];
}

type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
type JsonObject = { [key: string]: Json };

const objectOf = (value: Json | undefined): JsonObject =>
  typeof value === 'object' && value !== null && !Array.isArray(value) ? value : {};
const listOf = (value: Json | undefined): Json[] => (Array.isArray(value) ? value : []);
const textsOf = (value: Json | undefined) =>
  listOf(value).filter((one): one is string => typeof one === 'string');

function filterOf(value: Json | undefined, known: ReadonlySet<string>): FilterGroup {
  const { match, rules } = objectOf(value);
  return {
    match: match === 'any' ? 'any' : 'all',
    rules: listOf(rules).flatMap((rule): (FilterRule | FilterGroup)[] => {
      const one = objectOf(rule);
      if (one.rules) return [filterOf(one, known)];
      return known.has(String(one.column)) ? [one as FilterRule] : [];
    }),
  };
}

function sortOf(value: Json | undefined, known: ReadonlySet<string>): SortRule[] {
  return listOf(value).flatMap((rule) => {
    const { column, direction } = objectOf(rule);
    if (typeof column !== 'string' || !known.has(column)) return [];
    return [{ column, direction: direction === 'descending' ? 'descending' : 'ascending' }];
  });
}

function widthsOf(value: Json | undefined): Record<string, number> {
  const entries = Object.entries(objectOf(value));
  return Object.fromEntries(
    entries.filter(
      (entry): entry is [string, number] => typeof entry[1] === 'number' && entry[1] > 0,
    ),
  );
}

/**
 * Reads a saved state back. Text that is not JSON gives the empty state, and a rule on a column that
 * no longer exists is dropped, so a view saved last year still opens. The selection, the open details
 * and the page are not restored: they belong to the visit, not to the view.
 */
export function parseTableState(
  text: string | null | undefined,
  columns: readonly { id: string }[],
): Partial<DataTableState> {
  let saved: JsonObject;
  try {
    saved = objectOf(JSON.parse(text ?? '{}') as Json);
  } catch {
    return {};
  }
  const known = new Set(columns.map((column) => column.id));
  const layout = objectOf(saved.columns);
  return {
    sort: sortOf(saved.sort, known),
    filter: filterOf(saved.filter, known),
    search: typeof saved.search === 'string' ? saved.search : '',
    groupBy: textsOf(saved.groupBy).filter((id) => known.has(id)),
    expanded: textsOf(saved.expanded),
    columns: {
      order: textsOf(layout.order),
      widths: widthsOf(layout.widths),
      hidden: textsOf(layout.hidden),
      start: textsOf(layout.start),
      end: textsOf(layout.end),
    },
  };
}

/** The part of the state worth saving, as text. */
export function formatTableState(state: DataTableState): string {
  const { sort, filter, search, groupBy, expanded, columns } = state;
  return JSON.stringify({ sort, filter, search, groupBy, expanded, columns });
}

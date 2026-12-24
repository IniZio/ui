import { pathKey } from './lists.ts';
import { aggregate, compareValues, found, groupValue, matches, sortRows } from './query.ts';
import type {
  DataGroup,
  DataQuery,
  DataResult,
  DataSource,
  EngineColumn,
  GroupValue,
} from './types.ts';

type Bucket<R> = { value: GroupValue; rows: R[] };

export type LocalOptions<R> = {
  columns: readonly EngineColumn<R>[];
  children?: (row: R) => readonly R[] | undefined;
  rowId: (row: R) => string;
};

/** Splits rows by the group each falls in, in the order the groups first show. */
function split<R>(rows: readonly R[], column: EngineColumn<R>): Bucket<R>[] {
  const buckets = new Map<GroupValue, Bucket<R>>();
  for (const row of rows) {
    const value = groupValue(column.read(row), column.type);
    const bucket = buckets.get(value);
    if (bucket) bucket.rows.push(row);
    else buckets.set(value, { value, rows: [row] });
  }
  return [...buckets.values()];
}

/** Groups go by their value, descending when the sort says so, with the group of blanks last. */
function orderBuckets<R>(buckets: Bucket<R>[], column: EngineColumn<R>, query: DataQuery) {
  const rule = query.sort.find((one) => one.column === column.id);
  const sign = rule?.direction === 'descending' ? -1 : 1;
  const compare = column.compare ?? ((a, b) => compareValues(a, b, column.type));
  return buckets.sort((a, b) => {
    if (a.value === null || b.value === null)
      return Number(a.value === null) - Number(b.value === null);
    return compare(a.value, b.value) * sign;
  });
}

/**
 * An array as a source. It answers at once, so a table of local rows never shows a loading row. It
 * answers the same queries a server does, which is how one table serves both.
 */
export function localSource<R>(rows: readonly R[], options: LocalOptions<R>): DataSource<R> {
  const columns = new Map(options.columns.map((column) => [column.id, column]));
  const { children, rowId } = options;
  let viewKey: string | undefined;
  let view: readonly R[] = rows;
  let splits = new Map<string, Bucket<R>[]>();

  const passes = (row: R, query: DataQuery): boolean =>
    (matches(row, query.filter, columns) && found(row, query.search, columns.values())) ||
    (children?.(row)?.some((child) => passes(child, query)) ?? false);

  const arranged = (list: readonly R[], query: DataQuery) => {
    const all = query.filter.rules.length === 0 && query.search.trim() === '';
    return sortRows(all ? list : list.filter((row) => passes(row, query)), query.sort, columns);
  };

  const viewOf = (query: DataQuery) => {
    const key = JSON.stringify([query.sort, query.filter, query.search, query.groupBy]);
    if (key !== viewKey) {
      view = arranged(rows, query);
      viewKey = key;
      splits = new Map();
    }
    return view;
  };

  const bucketsAt = (query: DataQuery, path: readonly GroupValue[]): Bucket<R>[] => {
    const key = pathKey(path);
    const known = splits.get(key);
    if (known) return known;
    const column = columns.get(query.groupBy[path.length] ?? '');
    const made = column ? orderBuckets(split(rowsAt(query, path), column), column, query) : [];
    splits.set(key, made);
    return made;
  };

  const rowsAt = (query: DataQuery, path: readonly GroupValue[]): readonly R[] => {
    if (path.length === 0) return viewOf(query);
    const value = path[path.length - 1];
    return bucketsAt(query, path.slice(0, -1)).find((one) => one.value === value)?.rows ?? [];
  };

  let parents: Map<string, R> | undefined;
  const childrenOf = (parent: string): readonly R[] => {
    if (!parents) {
      parents = new Map();
      const walk = (list: readonly R[]) => {
        for (const row of list) {
          const under = children?.(row);
          if (under && under.length > 0) {
            parents?.set(rowId(row), row);
            walk(under);
          }
        }
      };
      walk(rows);
    }
    const row = parents.get(parent);
    return (row && children?.(row)) ?? [];
  };

  const listOf = (query: DataQuery): readonly R[] =>
    query.parent === undefined
      ? rowsAt(query, query.path)
      : arranged(childrenOf(query.parent), query);

  /** The rows and every row under them that passes, at any depth: what a tree shows once all of it is open. */
  const everyRow = (list: readonly R[], query: DataQuery): readonly R[] =>
    list.flatMap((row) => {
      const under = children?.(row)?.filter((child) => passes(child, query)) ?? [];
      return [row, ...everyRow(under, query)];
    });

  const totals = (query: DataQuery) => {
    if (!query.totals) return {};
    const all = children ? everyRow(viewOf(query), query) : viewOf(query);
    return { total: all.length, totals: aggregate(all, query.aggregates, columns) };
  };

  const groupsOf = (query: DataQuery): DataResult<R> => {
    const buckets = bucketsAt(query, query.path);
    const groups = buckets.slice(query.start, query.end).map((bucket): DataGroup => ({
      value: bucket.value,
      count: bucket.rows.length,
      aggregates: aggregate(bucket.rows, query.aggregates, columns),
    }));
    return { groups, count: buckets.length };
  };

  return {
    blockSize: Infinity,
    load(query) {
      viewOf(query);
      if (query.parent === undefined && query.path.length < query.groupBy.length)
        return { ...groupsOf(query), ...totals(query) };
      const list = listOf(query);
      const whole = query.start === 0 && query.end >= list.length;
      return {
        rows: whole ? list : list.slice(query.start, query.end),
        count: list.length,
        ...totals(query),
      };
    },
    ids(query) {
      return listOf(query).slice(query.start, query.end).map(rowId);
    },
  };
}

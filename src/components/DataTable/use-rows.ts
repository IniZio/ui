import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { named, toColumn, type Column, type DataColumn } from './column.ts';
import { localSource } from './engine/local.ts';
import { createModel, type Model, type ModelConfig } from './engine/model.ts';
import type { DataSource, DataTableState } from './engine/types.ts';
import type { TableState } from './use-table-state.ts';
import type { Size } from './use-viewport.ts';

export type DataTableTree<R> = {
  /** The rows under a row, for an array of rows. */
  children?: (row: R) => readonly R[] | undefined;
  /** Whether a row has rows under it, for a source that loads them when it opens. */
  hasChildren?: (row: R) => boolean;
};

export type Rows<R> = readonly R[] | DataSource<R>;

type Columns<R> = ReadonlyMap<string, Column<R>>;

export const isLocal = <R>(data: Rows<R>): data is readonly R[] => Array.isArray(data);

/** The columns as the engine and the page use them, by id. */
export const useColumns = <R>(columns: readonly DataColumn<R>[]): Columns<R> =>
  useMemo(
    () => new Map(named(columns.map(toColumn)).map((column) => [column.id, column])),
    [columns],
  );

/** One source for either kind of data. */
export function useSource<R>(
  data: Rows<R>,
  columns: Columns<R>,
  rowId: (row: R) => string,
  children: DataTableTree<R>['children'],
): DataSource<R> {
  const latest = useRef({ rowId, children });
  latest.current = { rowId, children };
  const nested = children !== undefined;
  return useMemo(() => {
    if (!isLocal(data)) return data;
    return localSource(data, {
      columns: [...columns.values()],
      rowId: (row) => latest.current.rowId(row),
      children: nested ? (row) => latest.current.children?.(row) : undefined,
    });
  }, [data, columns, nested]);
}

export function hasChildrenOf<R>(tree: DataTableTree<R> | undefined) {
  if (!tree) return undefined;
  return (row: R) => tree.hasChildren?.(row) ?? (tree.children?.(row)?.length ?? 0) > 0;
}

type Shape<R> = {
  source: DataSource<R>;
  columns: Columns<R>;
  state: DataTableState;
  size: Pick<Size, 'row' | 'group'>;
  rowId: (row: R) => string;
  tree: DataTableTree<R> | undefined;
  hasDetail: boolean;
  pageSize: number | undefined;
};

const NONE: readonly string[] = [];

export function configOf<R>(shape: Shape<R>): ModelConfig<R> {
  const { source, columns, state, size, rowId, tree, hasDetail, pageSize } = shape;
  const { sort, filter, search, groupBy, expanded, details, page } = state;
  return {
    source,
    rowId,
    sort,
    filter,
    search,
    groupBy: tree ? NONE : groupBy,
    aggregates: [...columns.values()].flatMap((column) =>
      column.aggregate ? [{ column: column.id, function: column.aggregate }] : [],
    ),
    hasChildren: hasChildrenOf(tree),
    expanded,
    details: hasDetail ? details : NONE,
    pageSize,
    page,
    rowHeight: size.row,
    groupHeight: size.group,
  };
}

/** The model of the rows, told of every change. */
export function useModel<R>(config: ModelConfig<R>): Model<R> {
  const [model] = useState(() => createModel(config));
  useSyncExternalStore(model.subscribe, model.version, model.version);
  useLayoutEffect(() => model.configure(config));
  useLayoutEffect(() => model.connect(), [model]);
  return model;
}

/** Keeps a held row in step with the product's own copy of it, without letting it move. */
export function useHeldRow<R>(
  held: string | undefined,
  model: Model<R>,
  source: DataSource<R>,
  data: Rows<R>,
  rowId: (row: R) => string,
) {
  const seen = useRef(source);
  useLayoutEffect(() => {
    if (seen.current === source) return;
    seen.current = source;
    if (held === undefined || !isLocal(data)) return;
    const row = data.find((one) => rowId(one) === held);
    if (row !== undefined) model.patch(held, row);
    model.refreshTotals(source);
  });
}

/** Says where a held row went once it is let go. */
export function useMoved<R>(
  model: Model<R>,
  held: string | undefined,
  say: (text: string) => void,
) {
  const before = useRef<{ key: string; at: number | undefined } | undefined>(undefined);
  useEffect(() => {
    if (held !== undefined) {
      before.current = { key: held, at: model.find(held) };
      return;
    }
    const from = before.current;
    before.current = undefined;
    const at = from && model.find(from.key);
    if (!from || at === from.at) return;
    say(at === undefined ? 'The row left this result' : `The row moved to row ${at + 1}`);
  }, [model, held, say]);
}

/** Goes to the last page when the rows no longer reach the page on show, after a larger page size or a shorter array. */
export function usePageInRange<R>(
  model: Model<R>,
  table: TableState,
  pageSize: number | undefined,
) {
  useLayoutEffect(() => {
    if (!pageSize || model.busy() || model.waiting() || model.failure()) return;
    const last = Math.max(Math.ceil(model.length() / pageSize) - 1, 0);
    if (table.state.page > last) table.change({ page: last });
  });
}

/** Says how many rows a new query found, once it has settled. */
export function useResultCount<R>(model: Model<R>, say: (text: string) => void) {
  const seen = useRef(model.runs());
  useEffect(() => {
    const total = model.total();
    if (model.runs() === seen.current || total === undefined) return;
    seen.current = model.runs();
    say(total === 1 ? '1 result' : `${total.toLocaleString('en')} results`);
  });
}

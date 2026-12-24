import { useEffect, useRef } from 'react';
import type { Column } from './column.ts';
import type { Model } from './engine/model.ts';
import { readRows, type ReadOptions } from './engine/read-rows.ts';
import { isSelected } from './engine/selection.ts';
import type {
  ColumnLayout,
  DataSource,
  DataTableState,
  ExportProgress,
  ExportTable,
  RowSelection,
} from './engine/types.ts';
import { exportTable } from './export-table.ts';
import type { TableState } from './use-table-state.ts';

export type ExportOptions = {
  /** The columns, by id, in the order wanted. The shown ones in the order they show when left out. */
  columns?: readonly string[];
  /** all is every row that matches the filter and the search, loaded or not. selected is the selected rows, also those the filter hides. */
  rows?: 'all' | 'selected';
  /** Adds the totals row. */
  totals?: boolean;
  /** Stops the export, which then rejects with the reason of the abort. */
  signal?: AbortSignal;
  /** Called after each answer of the source. */
  onProgress?: (progress: ExportProgress) => void;
};

export type ExportRows = (options?: ExportOptions) => Promise<ExportTable>;

type Options<R> = {
  label: string;
  /** The newest rows, also while the table holds an edited one in place. */
  source: DataSource<R>;
  local: boolean;
  model: Model<R>;
  table: TableState;
  columns: ReadonlyMap<string, Column<R>>;
  layout: ColumnLayout;
  /** The ids of the columns on screen, or undefined where a list row shows them all in one. */
  shown: readonly string[] | undefined;
  rowId: (row: R) => string;
  hasChildren: ((row: R) => boolean) | undefined;
};

/** The shown columns by the layout alone, for a list row below 640px. */
function shownBy({ order, hidden, start, end }: ColumnLayout): string[] {
  const loose = order.filter((id) => !start.includes(id) && !end.includes(id));
  return [...start, ...loose, ...end].filter((id) => !hidden.includes(id));
}

/** Selected rows that are all loaded and in one plain order need no request. */
function loadedOnes<R>(
  { local, model }: Options<R>,
  { groupBy }: DataTableState,
  selection: RowSelection | undefined,
): R[] | undefined {
  if (local || groupBy.length > 0 || selection?.mode !== 'include') return undefined;
  const ids = new Set(selection.ids);
  const rows = model.rowsWhere((id) => isSelected(selection, ids, id));
  return rows.length === ids.size ? rows : undefined;
}

/** Reads rows from the source for a file. It touches nothing the table shows, and stops when the table leaves the page. */
export function useExport<R>(options: Options<R>): ExportRows {
  const visit = useRef(new AbortController());
  useEffect(() => {
    if (visit.current.signal.aborted) visit.current = new AbortController();
    return () => visit.current.abort();
  }, []);

  return async (wanted = {}) => {
    const { label, table, columns, layout, rowId, hasChildren } = options;
    const state = table.now();
    const picked = (wanted.columns ?? options.shown ?? shownBy(layout)).map((id) => {
      const column = columns.get(id);
      if (!column) throw new Error(`The table has no column "${id}"`);
      return column;
    });
    const signals = [visit.current.signal, ...(wanted.signal ? [wanted.signal] : [])];
    const selection = wanted.rows === 'selected' ? state.selection : undefined;
    const loaded = loadedOnes(options, state, selection);
    const read: ReadOptions<R> = {
      source: loaded ? { load: () => ({ rows: loaded, count: loaded.length }) } : options.source,
      rowId,
      columns,
      sort: state.sort,
      filter: state.filter,
      search: state.search,
      selection,
      aggregates: wanted.totals
        ? picked.flatMap(({ id, aggregate }) =>
            aggregate ? [{ column: id, function: aggregate }] : [],
          )
        : [],
      hasChildren: loaded ? undefined : hasChildren,
      signal: AbortSignal.any(signals),
      onProgress: wanted.onProgress,
    };
    const { rows, totals } = await readRows(read);
    return exportTable(label, picked, rows, wanted.totals ? totals : undefined);
  };
}

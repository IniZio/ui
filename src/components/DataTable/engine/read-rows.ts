import { aggregate } from './query.ts';
import { isSelected } from './selection.ts';
import { NO_FILTER } from './state.ts';
import type {
  AggregateRule,
  Aggregates,
  DataQuery,
  DataResult,
  DataSource,
  EngineColumn,
  ExportProgress,
  FilterGroup,
  RowSelection,
  SortRule,
} from './types.ts';

/** How many rows one request of an export asks for, when the source does not say. */
const BLOCK = 1000;

export type ReadOptions<R> = {
  source: DataSource<R>;
  rowId: (row: R) => string;
  columns: ReadonlyMap<string, EngineColumn<R>>;
  sort: readonly SortRule[];
  filter: FilterGroup;
  search: string;
  /** Reads the selected rows only. */
  selection?: RowSelection;
  /** The totals wanted. None when left out. */
  aggregates?: readonly AggregateRule[];
  /** In a tree, whether a row has rows under it. */
  hasChildren?: (row: R) => boolean;
  signal: AbortSignal;
  onProgress?: (progress: ExportProgress) => void;
};

/** Which rows to look through. A list of ids can name rows no filter shows, so it looks through all of them. */
function scopeOf<R>({ selection, filter, search }: ReadOptions<R>) {
  if (!selection) return { filter, search };
  return selection.mode === 'include' ? { filter: NO_FILTER, search: '' } : selection.scope;
}

const sizeOf = <R>({ source }: ReadOptions<R>) => source.blockSize ?? BLOCK;

function queryAt<R>(options: ReadOptions<R>, parent: string | undefined, start: number): DataQuery {
  const { sort, selection, aggregates = [] } = options;
  const size = sizeOf(options);
  return {
    ...scopeOf(options),
    start,
    end: size === Infinity ? Number.MAX_SAFE_INTEGER : start + size,
    sort,
    groupBy: [],
    path: [],
    parent,
    // The totals of a source are those of its result, so the ones of a selection are worked out here.
    aggregates: selection ? [] : aggregates,
    totals: parent === undefined && start === 0,
  };
}

/** Ends at once on an abort, also when the source does not listen to its signal. */
function unlessAborted<T>(work: Promise<T>, signal: AbortSignal): Promise<T> {
  return new Promise((resolve, reject) => {
    const stop = () => reject(signal.reason as Error);
    signal.addEventListener('abort', stop, { once: true });
    void work.then(resolve, reject).finally(() => signal.removeEventListener('abort', stop));
  });
}

/** Whether a list ended with an answer. With no known count it ends at the first short answer, as it does on the page. */
function ended(count: number, next: number, got: number, size: number): boolean {
  if (count < 0) return got < size;
  if (next < count && got === 0)
    throw new Error(`The source has ${count} rows but sent none after row ${next}`);
  return next >= count;
}

/** The count of a plain list is all its rows. A tree's is its top rows only, and -1 is not known. */
const plainCount = <R>({ count }: DataResult<R>, tree: boolean) =>
  tree || count < 0 ? undefined : count;

const isWanted = (selection: RowSelection | undefined, ids: ReadonlySet<string>, id: string) =>
  !selection || isSelected(selection, ids, id);

/** The totals as the source gives them for its whole result, or worked out from the rows read. */
function totalsOf<R>(
  { selection, aggregates = [], columns }: ReadOptions<R>,
  rows: readonly R[],
  given: Aggregates | undefined,
): Aggregates | undefined {
  if (aggregates.length === 0) return undefined;
  return (selection ? undefined : given) ?? aggregate(rows, aggregates, columns);
}

type Ask<R> = (query: DataQuery) => Promise<DataResult<R>>;

/** The rows of a list block by block, and in a tree each row's children after it. */
async function* walk<R>(options: ReadOptions<R>, ask: Ask<R>, parent?: string): AsyncGenerator<R> {
  const { rowId, hasChildren } = options;
  for (let start = 0; ;) {
    const { rows = [], count } = await ask(queryAt(options, parent, start));
    for (const row of rows) {
      yield row;
      if (hasChildren?.(row)) yield* walk(options, ask, rowId(row));
    }
    start += rows.length;
    if (ended(count, start, rows.length, sizeOf(options))) return;
  }
}

/**
 * Reads every row a query matches, one request at a time. It keeps nothing of the table's own, so the
 * page does not change. An error or an abort rejects, and nothing of what was read comes back, since
 * part of an export looks like all of it.
 */
export async function readRows<R>(
  options: ReadOptions<R>,
): Promise<{ rows: R[]; totals: Aggregates | undefined }> {
  const { source, rowId, selection, hasChildren, signal, onProgress } = options;
  const ids = new Set(selection?.ids);
  const most = selection?.mode === 'include' ? ids.size : Infinity;
  const rows: R[] = [];
  let first: DataResult<R> | undefined;
  let done = 0;

  const ask: Ask<R> = async (query) => {
    signal.throwIfAborted();
    const result = await unlessAborted(Promise.resolve(source.load(query, { signal })), signal);
    first ??= result;
    done += result.rows?.length ?? 0;
    const total = first.total ?? plainCount(first, hasChildren !== undefined);
    onProgress?.({ done, total });
    return result;
  };
  for await (const row of walk(options, ask)) {
    if (isWanted(selection, ids, rowId(row))) rows.push(row);
    if (rows.length >= most) break;
  }
  return { rows, totals: totalsOf(options, rows, first?.totals) };
}

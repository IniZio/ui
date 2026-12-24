import { layOut, rowOf, segmentAt, type Layout, type Segment } from './layout.ts';
import { emptyBlock, pathKey, placeOf, type Block, type List } from './lists.ts';
import type {
  AggregateRule,
  Aggregates,
  DataGroup,
  DataQuery,
  DataResult,
  DataSource,
  FilterGroup,
  GroupValue,
  SortRule,
} from './types.ts';

/** What the model shows. The React layer hands it over on every change. */
export type ModelConfig<R> = {
  source: DataSource<R>;
  rowId: (row: R) => string;
  sort: readonly SortRule[];
  filter: FilterGroup;
  search: string;
  groupBy: readonly string[];
  aggregates: readonly AggregateRule[];
  /** In a tree, whether a row has rows under it. */
  hasChildren: ((row: R) => boolean) | undefined;
  expanded: readonly string[];
  details: readonly string[];
  /** Rows on a page, or undefined for one long table. */
  pageSize: number | undefined;
  page: number;
  rowHeight: number;
  groupHeight: number;
};

type Place = { key: string; index: number; level: number; item: number; siblings: number };

/** One row as the table draws it. */
export type ViewRow<R> = Place &
  (
    | { kind: 'row'; row: R; open: boolean | undefined }
    | {
        kind: 'group';
        column: string;
        value: GroupValue;
        path: readonly GroupValue[];
        count: number;
        aggregates: Aggregates;
        open: boolean;
      }
    | { kind: 'detail'; row: R; owner: string }
    | { kind: 'loading' }
    | {
        kind: 'failed';
        error: Error;
        /** The rows the failed request asked for, from 1. */
        from: number;
        to: number;
        /** One row in twelve says what happened, so a message is always in view and never fills it. */
        says: boolean;
        retry: () => void;
      }
  );

/** One run of a query: its lists, and what it found in all. */
type Run<R> = {
  /** The query is not the one before it, so the table goes back to its top. */
  fresh: boolean;
  root: List<R>;
  lists: Map<string, List<R>>;
  /** The ids in each group, once something asked. */
  leaves: Map<string, readonly string[]>;
  total: number | undefined;
  totals: Aggregates;
};

/** Rows known to be in one group. whole means there are no others. */
export type KnownGroup = { path: readonly GroupValue[]; ids: readonly string[]; whole: boolean };

export type Model<R> = {
  /**
   * Starts asking the source, and gives back the way to stop. Stopping drops every request under way,
   * and starting again asks for what was dropped. An array needs neither: it has answered already.
   */
  connect: () => () => void;
  configure: (config: ModelConfig<R>) => void;
  layout: () => Layout<R>;
  view: (index: number) => ViewRow<R> | undefined;
  /** Asks for what is missing between two rows, and drops requests for rows that left. */
  ensure: (from: number, to: number) => void;
  /** Asks for every row again. The old rows stay until the new ones come. */
  refresh: () => void;
  /** Works the totals out again and leaves the rows alone. */
  refreshTotals: (source?: DataSource<R>) => void;
  /** Shows a row in the place of the one with its id. */
  patch: (id: string, row: R) => void;
  find: (key: string) => number | undefined;
  /** The ids of the rows between two row indexes, both included. */
  idsBetween: (from: number, to: number) => Promise<readonly string[]>;
  /** The index of each group or tree row that holds a row, outermost first. */
  holders: (index: number) => number[];
  /** The ids of the rows in a group when they are known without asking, or undefined. */
  leaves: (path: readonly GroupValue[], count: number) => readonly string[] | undefined;
  /** The groups whose rows are known, in part from loaded rows or whole from an answer with ids. */
  known: () => KnownGroup[];
  /** The ids of the rows in a group. */
  idsUnder: (path: readonly GroupValue[], count: number) => Promise<readonly string[]>;
  setDetailHeight: (id: string, height: number) => void;
  /** The loaded rows whose id passes, in the order they show. */
  rowsWhere: (test: (id: string) => boolean) => R[];
  /** Every loaded row, in no fixed order. */
  loaded: () => R[];
  total: () => number | undefined;
  /** How many items the top list has. Pages count these. */
  length: () => number;
  totals: () => Aggregates;
  /** A query is running whose rows do not show yet. */
  busy: () => boolean;
  /** Nothing has come yet, not even the first rows. */
  waiting: () => boolean;
  /** Goes up when the rows of a new query show. The same query asked again leaves it. */
  runs: () => number;
  failure: () => { error: Error; retry: () => void } | undefined;
  subscribe: (listener: () => void) => () => void;
  version: () => number;
};

const BLOCK = 100;
const FIRST_GUESS = 12;
const GROUP_GUESS = 3;
/** How high a detail is taken to be before it is measured. */
const DETAIL_GUESS = 120;
const SAYS_EVERY = 12;
const LAYOUT_KEYS = [
  'expanded',
  'details',
  'page',
  'pageSize',
  'rowHeight',
  'groupHeight',
] as const;
/** How many rows one Shift range or one group can add by id. */
export const ID_LIMIT = 10_000;

const isPromise = <T>(value: Promise<T> | T): value is Promise<T> =>
  typeof value === 'object' && value !== null && 'then' in value;

const asError = (reason: Error | string | undefined) =>
  reason instanceof Error ? reason : new Error(String(reason ?? 'The rows did not load'));

/** Keeps the rows of one table: what is loaded, what is asked for, and where each row sits. It touches no DOM. */
export function createModel<R>(first: ModelConfig<R>): Model<R> {
  let config = first;
  let run = freshRun();
  let next: Run<R> | undefined;
  let version = 0;
  let swaps = 0;
  let laidOut: Layout<R> | undefined;
  let views = new Map<number, ViewRow<R>>();
  const heights = new Map<string, number>();
  const listeners = new Set<() => void>();
  let connected = false;
  /** The query to ask once the table is connected, and whether its rows are new to the table. */
  let owed: { fresh: boolean } | undefined;
  /** Ends the requests for ids when the table leaves. */
  let visit = new AbortController();
  /** Ends the request for totals. It is set while one is under way. */
  let totalling: AbortController | undefined;

  const answersAtOnce = (source: DataSource<R>) => source.blockSize === Infinity;
  const instant = () => answersAtOnce(config.source);

  function changed() {
    laidOut = undefined;
    views = new Map();
    version += 1;
  }
  function emit() {
    changed();
    for (const listener of listeners) listener();
  }

  function newList(key: string, path: readonly GroupValue[], parent?: string): List<R> {
    return {
      key,
      kind: parent === undefined && path.length < config.groupBy.length ? 'groups' : 'rows',
      level: 1,
      path,
      parent,
      count: FIRST_GUESS,
      known: false,
      blocks: new Map(),
    };
  }
  function freshRun(fresh = true): Run<R> {
    return {
      fresh,
      root: newList('', []),
      lists: new Map(),
      leaves: new Map(),
      total: undefined,
      totals: {},
    };
  }

  const sizeOf = (list: List<R>) => {
    const { pageSize, source } = config;
    const size = source.blockSize ?? BLOCK;
    return pageSize && size !== Infinity && list.key === '' ? pageSize : size;
  };
  const firstShown = () => (config.pageSize ? config.page * config.pageSize : 0);
  const blockStart = (list: List<R>, item: number) => {
    const size = sizeOf(list);
    return size === Infinity ? 0 : Math.floor(item / size) * size;
  };

  function queryFor(list: List<R>, start: number, end: number, totals: boolean): DataQuery {
    const { sort, filter, search, groupBy, aggregates } = config;
    const { path, parent } = list;
    return { start, end, sort, filter, search, groupBy, path, parent, aggregates, totals };
  }

  /** Reads the count of an answer. A list of unknown length keeps room for one more block until an answer falls short. */
  function measure(list: List<R>, start: number, size: number, result: DataResult<R>) {
    const got = (result.rows ?? result.groups ?? []).length;
    list.known = true;
    if (result.count >= 0) list.count = result.count;
    else if (got < size) list.count = start + got;
    else list.count = Math.max(list.count, start + got + FIRST_GUESS);
  }

  /** count is the rows in all only for a plain list. With groups or a tree it is the length of the top list. */
  function keepTotals(into: Run<R>, result: DataResult<R>) {
    into.totals = result.totals ?? {};
    const nested = config.groupBy.length > 0 || config.hasChildren !== undefined;
    const own = nested || result.count < 0 ? undefined : result.count;
    into.total = result.total ?? own;
  }

  function settle(
    into: Run<R>,
    list: List<R>,
    start: number,
    query: DataQuery,
    result: DataResult<R>,
  ) {
    list.blocks.set(start, {
      ...emptyBlock<R>(start),
      status: 'ready',
      rows: result.rows ?? [],
      groups: result.groups ?? [],
    });
    measure(list, start, query.end - query.start, result);
    if (query.totals) keepTotals(into, result);
    show(into);
  }

  function fail(into: Run<R>, list: List<R>, start: number, reason: Error | string | undefined) {
    list.blocks.set(start, { ...emptyBlock<R>(start), status: 'failed', error: asError(reason) });
    show(into);
  }

  /** Puts a run on show once its first answer is in. Until then the rows of the run before it stay. */
  function show(into: Run<R>) {
    if (into !== next) return;
    run = into;
    next = undefined;
    if (into.fresh) swaps += 1;
  }

  function request(into: Run<R>, list: List<R>, start: number, totals = false) {
    const size = sizeOf(list);
    const query = queryFor(
      list,
      start,
      size === Infinity ? Number.MAX_SAFE_INTEGER : start + size,
      totals,
    );
    const abort = new AbortController();
    const before = list.blocks.get(start) ?? emptyBlock<R>(start);
    const status = before.status === 'ready' ? 'ready' : 'loading';
    list.blocks.set(start, { ...before, status, stale: false, abort });
    const current = () => !abort.signal.aborted && list.blocks.get(start)?.abort === abort;
    try {
      const answer = config.source.load(query, { signal: abort.signal });
      if (!isPromise(answer)) return settle(into, list, start, query, answer);
      answer.then(
        (result) => {
          if (!current()) return;
          settle(into, list, start, query, result);
          emit();
        },
        (reason: Error) => {
          if (!current()) return;
          fail(into, list, start, reason);
          emit();
        },
      );
    } catch (reason) {
      fail(into, list, start, reason as Error);
    }
  }

  function dropRequests(from: Run<R> | undefined) {
    if (!from) return;
    for (const list of [from.root, ...from.lists.values()])
      for (const block of list.blocks.values()) block.abort?.abort();
  }

  function dropAll() {
    dropRequests(next);
    dropRequests(run);
    totalling?.abort();
    totalling = undefined;
  }

  const isAsking = (of: Run<R>) =>
    [of.root, ...of.lists.values()].some((list) =>
      [...list.blocks.values()].some((block) => block.abort),
    );

  function connect() {
    connected = true;
    visit = new AbortController();
    if (owed) {
      const { fresh } = owed;
      owed = undefined;
      start(fresh);
      emit();
    }
    return () => {
      if (next || totalling || isAsking(run)) owed = { fresh: next?.fresh ?? false };
      connected = false;
      dropAll();
      next = undefined;
      visit.abort();
    };
  }

  /** Runs the query afresh. An array answers at once. A server's old rows stay until its first answer. */
  function start(fresh = true) {
    if (!connected && !instant()) {
      owed = { fresh: fresh || owed?.fresh === true };
      return;
    }
    dropAll();
    next = freshRun(fresh || next?.fresh === true);
    request(next, next.root, blockStart(next.root, firstShown()), true);
  }

  const openKeys = () => new Set(config.expanded);

  /** The list under an open group or tree row, made when it is first needed. */
  function under(list: List<R>, place: number, key: string): List<R> | undefined {
    if (!openKeys().has(key)) return undefined;
    const known = run.lists.get(key);
    if (known) return known;
    const made = list.kind === 'groups' ? groupList(list, place, key) : childList(list, place, key);
    if (!made) return undefined;
    made.level = list.level + 1;
    run.lists.set(key, made);
    if (instant()) request(run, made, 0);
    return made;
  }
  function groupList(list: List<R>, place: number, key: string) {
    const group = itemAt(list, place)?.group;
    if (!group) return undefined;
    const made = newList(key, [...list.path, group.value]);
    made.count = made.kind === 'rows' ? group.count : Math.min(GROUP_GUESS, group.count);
    return made;
  }
  function childList(list: List<R>, place: number, key: string) {
    const row = itemAt(list, place)?.row;
    if (row === undefined || !config.hasChildren?.(row)) return undefined;
    return { ...newList(key, [], key), count: 1 };
  }

  function blockAt(list: List<R>, item: number): Block<R> | undefined {
    return list.blocks.get(blockStart(list, item));
  }
  function itemAt(list: List<R>, item: number): { row?: R; group?: DataGroup } | undefined {
    const block = blockAt(list, item);
    if (!block) return undefined;
    return { row: block.rows[item - block.start], group: block.groups[item - block.start] };
  }

  function layout(): Layout<R> {
    if (laidOut) return laidOut;
    const from = firstShown();
    const { root } = run;
    const details = new Set(config.details);
    laidOut = layOut({
      root,
      rowHeight: config.rowHeight,
      groupHeight: config.groupHeight,
      from: Math.min(from, root.count),
      to: config.pageSize ? Math.min(root.count, from + config.pageSize) : root.count,
      rowId: config.rowId,
      special: new Set([...config.expanded, ...config.details]),
      under,
      detailHeight: (list, key) =>
        list.kind === 'rows' && details.has(key) ? (heights.get(key) ?? DETAIL_GUESS) : undefined,
    });
    return laidOut;
  }

  const placeFor = (segment: Segment<R>, index: number, key: string): Place => ({
    key,
    index,
    level: segment.list.level,
    item: segment.item + index - segment.row,
    siblings: segment.list.count,
  });

  function failedRow(block: Block<R>, place: Place, list: List<R>): ViewRow<R> {
    const to = Math.min(list.count, block.start + sizeOf(list));
    return {
      ...place,
      kind: 'failed',
      error: block.error as Error,
      from: block.start + 1,
      to,
      says: (place.item - block.start) % SAYS_EVERY === 0,
      retry: () => {
        request(run, list, block.start, list === run.root);
        emit();
      },
    };
  }

  function groupRow(place: Place, list: List<R>, group: DataGroup): ViewRow<R> {
    const path = [...list.path, group.value];
    const key = pathKey(path);
    return {
      ...place,
      key,
      kind: 'group',
      column: config.groupBy[list.path.length] ?? '',
      value: group.value,
      path,
      count: group.count,
      aggregates: group.aggregates ?? {},
      open: config.expanded.includes(key),
    };
  }

  function dataRow(place: Place, row: R): ViewRow<R> {
    const key = config.rowId(row);
    const open = config.hasChildren?.(row) ? config.expanded.includes(key) : undefined;
    return { ...place, key, kind: 'row', row, open };
  }

  function draw(index: number): ViewRow<R> | undefined {
    const segment = segmentAt(layout(), index);
    if (!segment) return undefined;
    const { list } = segment;
    const item = segment.item + index - segment.row;
    const place = placeFor(segment, index, `${list.key}:${item}`);
    const { row, group } = itemAt(list, item) ?? {};
    if (row !== undefined) {
      if (segment.kind === 'items') return dataRow(place, row);
      const owner = config.rowId(row);
      return { ...place, kind: 'detail', key: `${owner}:detail`, row, owner };
    }
    if (group) return groupRow(place, list, group);
    const block = blockAt(list, item);
    if (block?.status === 'failed') return failedRow(block, place, list);
    return { ...place, kind: 'loading' };
  }

  function view(index: number): ViewRow<R> | undefined {
    const known = views.get(index);
    if (known) return known;
    const made = draw(index);
    if (made) views.set(index, made);
    return made;
  }

  /** The blocks that hold the rows between two row indexes. */
  function wanted(from: number, to: number): Map<List<R>, Set<number>> {
    const blocks = new Map<List<R>, Set<number>>();
    for (const segment of layout().segments) {
      if (segment.kind === 'detail') continue;
      const start = Math.max(from, segment.row);
      const end = Math.min(to, segment.row + segment.count);
      const { list } = segment;
      for (let row = start; row < end;) {
        const item = segment.item + row - segment.row;
        const at = blockStart(list, item);
        blocks.set(list, (blocks.get(list) ?? new Set()).add(at));
        row += at + sizeOf(list) - item;
      }
    }
    return blocks;
  }

  function ensure(from: number, to: number) {
    if (next) return;
    const blocks = wanted(from, to);
    let asked = false;
    for (const list of [run.root, ...run.lists.values()]) {
      dropUnwanted(list, blocks.get(list));
      for (const at of missing(list, blocks.get(list))) {
        request(run, list, at);
        asked = true;
      }
    }
    if (asked) emit();
  }
  function dropUnwanted(list: List<R>, wants: ReadonlySet<number> | undefined) {
    for (const block of list.blocks.values()) {
      if (!block.abort || block.status !== 'loading' || wants?.has(block.start)) continue;
      block.abort.abort();
      list.blocks.delete(block.start);
    }
  }
  const missing = (list: List<R>, wants: ReadonlySet<number> | undefined) =>
    [...(wants ?? [])].filter((at) => list.blocks.get(at)?.stale ?? true);

  function refreshTotals(source = config.source) {
    if (!connected && !answersAtOnce(source)) return start(false);
    const into = run;
    totalling?.abort();
    const abort = new AbortController();
    totalling = abort;
    const settleTotals = (result: DataResult<R> | undefined) => {
      if (abort.signal.aborted) return;
      totalling = undefined;
      if (result) keepTotals(into, result);
      else into.totals = {};
      emit();
    };
    const answer = source.load(queryFor(run.root, 0, 0, true), { signal: abort.signal });
    if (!isPromise(answer)) return settleTotals(answer);
    answer.then(settleTotals, () => settleTotals(undefined));
  }

  function refresh() {
    if (instant() || next || !connected) {
      start(false);
      return emit();
    }
    for (const list of [run.root, ...run.lists.values()])
      for (const block of [...list.blocks.values()]) {
        if (block.status === 'ready') block.stale = true;
        else list.blocks.delete(block.start);
      }
    refreshTotals();
    emit();
  }

  const queryKey = (of: ModelConfig<R>) =>
    JSON.stringify([
      of.sort,
      of.filter,
      of.search,
      of.groupBy,
      of.aggregates,
      Boolean(of.hasChildren),
    ]);

  function configure(to: ModelConfig<R>) {
    const from = config;
    config = to;
    if (queryKey(from) !== queryKey(to)) start();
    else if (from.pageSize !== to.pageSize && !instant()) start(false);
    else if (from.source !== to.source) return refresh();
    else if (LAYOUT_KEYS.every((key) => from[key] === to[key])) return;
    emit();
  }

  async function fetchIds(query: DataQuery): Promise<readonly string[]> {
    const options = { signal: visit.signal };
    if (query.end - query.start > ID_LIMIT) throw new Error('Too many rows for one range');
    if (config.source.ids) return config.source.ids(query, options);
    return ((await config.source.load(query, options)).rows ?? []).map(config.rowId);
  }

  function loadedIds(list: List<R>, from: number, to: number): string[] | undefined {
    const ids: string[] = [];
    for (let item = from; item < to; item++) {
      const row = itemAt(list, item)?.row;
      if (row === undefined) return undefined;
      ids.push(config.rowId(row));
    }
    return ids;
  }

  async function idsBetween(from: number, to: number) {
    const parts = layout().segments.flatMap((segment) => {
      const start = Math.max(from, segment.row);
      const end = Math.min(to + 1, segment.row + segment.count);
      if (segment.kind === 'detail' || segment.list.kind === 'groups' || start >= end) return [];
      const first = segment.item + start - segment.row;
      const last = first + end - start;
      const known = loadedIds(segment.list, first, last);
      return [known ?? fetchIds(queryFor(segment.list, first, last, false))];
    });
    return (await Promise.all(parts)).flat();
  }

  const leafQuery = (path: readonly GroupValue[], count: number): DataQuery => ({
    ...queryFor(newList('', path), 0, count, false),
    groupBy: config.groupBy.slice(0, path.length),
  });

  async function idsUnder(path: readonly GroupValue[], count: number) {
    const known = leaves(path, count);
    if (known) return known;
    const into = run;
    const ids = await fetchIds(leafQuery(path, count));
    into.leaves.set(pathKey(path), ids);
    return ids;
  }

  function leaves(path: readonly GroupValue[], count: number): readonly string[] | undefined {
    const key = pathKey(path);
    const known = run.leaves.get(key);
    if (known || !instant()) return known;
    const ids = config.source.ids?.(leafQuery(path, count), { signal: visit.signal });
    if (!ids || isPromise(ids)) return undefined;
    run.leaves.set(key, ids);
    return ids;
  }

  function holders(index: number): number[] {
    const chain: number[] = [];
    let segment = segmentAt(layout(), index);
    for (;;) {
      const holder = segment && layout().holders.get(segment.list.key);
      if (holder === undefined) return chain;
      chain.unshift(holder);
      segment = segmentAt(layout(), holder);
    }
  }

  function rowsIn({ kind, list, item, count }: Segment<R>, test: (id: string) => boolean): R[] {
    if (kind === 'detail' || list.kind === 'groups') return [];
    const blocks = [...list.blocks.values()].sort((a, b) => a.start - b.start);
    return blocks.flatMap((block) =>
      block.rows
        .slice(Math.max(0, item - block.start), Math.max(0, item + count - block.start))
        .filter((row) => test(config.rowId(row))),
    );
  }

  function find(key: string): number | undefined {
    for (const list of [run.root, ...run.lists.values()]) {
      const place = placeOf(list, key, config.rowId);
      const row = place === undefined ? undefined : rowOf(layout(), list, place);
      if (row !== undefined) return row;
    }
    return undefined;
  }

  function patch(id: string, row: R) {
    for (const list of [run.root, ...run.lists.values()])
      for (const block of list.blocks.values()) {
        const at = block.rows.findIndex((one) => config.rowId(one) === id);
        if (at < 0) continue;
        block.rows = block.rows.with(at, row);
        block.places = undefined;
      }
    emit();
  }

  function failure() {
    const block = run.root.blocks.get(blockStart(run.root, firstShown()));
    if (run.root.known || block?.status !== 'failed') return undefined;
    const retry = () => {
      request(run, run.root, block.start, true);
      emit();
    };
    return { error: block.error as Error, retry };
  }

  start();
  return {
    connect,
    configure,
    layout,
    view,
    ensure,
    refresh,
    refreshTotals,
    patch,
    find,
    idsBetween,
    idsUnder,
    leaves,
    known: () => [
      ...[...run.leaves].map(([key, ids]) => ({
        path: JSON.parse(key) as GroupValue[],
        ids,
        whole: true,
      })),
      ...[...run.lists.values()].flatMap((list) => {
        if (list.kind === 'groups') return [];
        const ids = [...list.blocks.values()].flatMap((block) => block.rows.map(config.rowId));
        return [{ path: list.path, ids, whole: false }];
      }),
    ],
    holders,
    setDetailHeight(id, height) {
      if (heights.get(id) === height) return;
      heights.set(id, height);
      emit();
    },
    rowsWhere: (test) => layout().segments.flatMap((segment) => rowsIn(segment, test)),
    loaded: () =>
      [run.root, ...run.lists.values()].flatMap((list) =>
        [...list.blocks.values()].flatMap((block) => block.rows),
      ),
    total: () => run.total,
    length: () => run.root.count,
    totals: () => run.totals,
    busy: () => next !== undefined,
    waiting: () => !run.root.known && !failure(),
    runs: () => swaps,
    failure,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    version: () => version,
  };
}

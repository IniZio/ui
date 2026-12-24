import { placeOf, type List } from './lists.ts';

/** A run of rows of one height: items of a list, or the one detail row under an item. */
export type Segment<R> = {
  kind: 'items' | 'detail';
  list: List<R>;
  /** The place in the list of the run's first item, or of the item the detail belongs to. */
  item: number;
  count: number;
  /** The row index of the first row, and its distance from the top. */
  row: number;
  top: number;
  height: number;
};

/** Every row the table shows, as runs with their place. An open item adds two runs at most, so 100,000 rows are one run. */
export type Layout<R> = {
  segments: readonly Segment<R>[];
  rows: number;
  height: number;
  /** The row index of the item that holds each list, by list key. */
  holders: ReadonlyMap<string, number>;
};

export type LayoutOptions<R> = {
  root: List<R>;
  rowHeight: number;
  groupHeight: number;
  /** The part of the top list that shows, in a table with pages. */
  from: number;
  to: number;
  rowId: (row: R) => string;
  /** The keys of open items and of rows with a detail. */
  special: ReadonlySet<string>;
  /** The open list under an item, if it has one. */
  under: (list: List<R>, place: number, key: string) => List<R> | undefined;
  /** The height of the detail under an item, if it shows one. */
  detailHeight: (list: List<R>, key: string) => number | undefined;
};

/** Lays the lists out as one column of rows. */
export function layOut<R>(options: LayoutOptions<R>): Layout<R> {
  const { root, rowHeight, groupHeight, rowId, special, under, detailHeight } = options;
  const segments: Segment<R>[] = [];
  const holders = new Map<string, number>();
  let row = 0;
  let top = 0;
  const add = (segment: Omit<Segment<R>, 'row' | 'top'>) => {
    if (segment.count <= 0) return;
    segments.push({ ...segment, row, top });
    row += segment.count;
    top += segment.count * segment.height;
  };
  /** The special items of a list, in order. Only loaded ones can be found. */
  const stops = (list: List<R>, from: number, to: number) =>
    [...special]
      .flatMap((key): [number, string][] => {
        const place = placeOf(list, key, rowId);
        return place === undefined || place < from || place >= to ? [] : [[place, key]];
      })
      .sort((a, b) => a[0] - b[0]);
  const walk = (list: List<R>, from: number, to: number) => {
    const itemHeight = list.kind === 'groups' ? groupHeight : rowHeight;
    let next = from;
    for (const [place, key] of stops(list, from, to)) {
      add({ kind: 'items', list, item: next, count: place + 1 - next, height: itemHeight });
      next = place + 1;
      const holder = row - 1;
      const height = detailHeight(list, key);
      if (height !== undefined) add({ kind: 'detail', list, item: place, count: 1, height });
      const child = under(list, place, key);
      if (!child) continue;
      holders.set(child.key, holder);
      walk(child, 0, child.count);
    }
    add({ kind: 'items', list, item: next, count: to - next, height: itemHeight });
  };
  walk(root, options.from, options.to);
  return { segments, rows: row, height: top, holders };
}

/** The last run whose measure is not past the value. */
function search<R>(
  segments: readonly Segment<R>[],
  value: number,
  measure: 'row' | 'top',
): Segment<R> | undefined {
  let low = 0;
  let high = segments.length - 1;
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    if ((segments[middle] as Segment<R>)[measure] <= value) low = middle;
    else high = middle - 1;
  }
  return segments[low];
}

/** The run a row index is in. */
export function segmentAt<R>(layout: Layout<R>, row: number): Segment<R> | undefined {
  return row < 0 || row >= layout.rows ? undefined : search(layout.segments, row, 'row');
}

/** The distance of a row from the top. The row after the last one is at the full height. */
export function topOf<R>(layout: Layout<R>, row: number): number {
  if (row <= 0) return 0;
  const segment = segmentAt(layout, row);
  return segment ? segment.top + (row - segment.row) * segment.height : layout.height;
}

/** The row at a distance from the top, held inside the table. */
export function rowAt<R>(layout: Layout<R>, distance: number): number {
  const at = Math.max(0, distance);
  const segment = search(layout.segments, at, 'top');
  if (!segment) return 0;
  const into = Math.floor((at - segment.top) / Math.max(1, segment.height));
  return segment.row + Math.min(into, segment.count - 1);
}

/** The row index of an item of a list, when it shows. */
export function rowOf<R>(layout: Layout<R>, list: List<R>, item: number): number | undefined {
  const segment = layout.segments.find(
    (one) =>
      one.kind === 'items' && one.list === list && one.item <= item && item < one.item + one.count,
  );
  return segment && segment.row + item - segment.item;
}

/** An index that is drawn, or a stretch that is left out and only takes its room. */
export type Slice = { gap: false; index: number } | { gap: true; from: number; to: number };

/** What to draw of a line of count items: the window, some extra indexes, and the gaps between. Rows and columns both use it. */
export function slices(count: number, from: number, to: number, extra: Iterable<number>): Slice[] {
  const drawn = new Set<number>();
  for (let index = Math.max(0, from); index < Math.min(count, to); index++) drawn.add(index);
  for (const index of extra) if (index >= 0 && index < count) drawn.add(index);
  const result: Slice[] = [];
  let next = 0;
  for (const index of [...drawn].sort((a, b) => a - b)) {
    if (index > next) result.push({ gap: true, from: next, to: index });
    result.push({ gap: false, index });
    next = index + 1;
  }
  if (next < count) result.push({ gap: true, from: next, to: count });
  return result;
}

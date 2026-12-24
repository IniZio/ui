import type { ColumnLayout } from './types.ts';

export type Width = number | `${number}fr`;

/** What the layout of columns needs to know of one column. */
export type LayoutColumn = {
  id: string;
  width?: Width;
  minWidth?: number;
  maxWidth?: number;
  hidden?: boolean;
  pin?: 'start' | 'end';
  /** The table's own column, such as the checkboxes: its width is not a person's to change. */
  fixed?: boolean;
};

export type Zone = 'start' | 'centre' | 'end';

/** A column with its place on screen. offset is its distance from the start of the row. */
export type PlacedColumn<C> = {
  column: C;
  zone: Zone;
  width: number;
  offset: number;
  /** For a pinned column: how far from its edge it sticks. */
  inset: number;
};

export type Arrangement<C> = { columns: readonly PlacedColumn<C>[]; width: number };

const MIN_WIDTH = 64;
/** The least room, as a share of the table, that pinned columns leave to the rest. */
const PINNED_SHARE = 0.6;

export const NO_LAYOUT: ColumnLayout = { order: [], widths: {}, hidden: [], start: [], end: [] };

/** The layout with every column named: what the state says, then what the definitions say for columns it does not know. */
export function resolveLayout(
  columns: readonly LayoutColumn[],
  layout: ColumnLayout,
): ColumnLayout {
  const ids = columns.map((column) => column.id);
  const exists = new Set(ids);
  const known = new Set(layout.order);
  const fresh = columns.filter((column) => !known.has(column.id));
  const order = layout.order.filter((id) => exists.has(id));
  for (const { id } of fresh) order.splice(placeAfterNeighbour(ids, order, id), 0, id);
  const pinned = (pin: 'start' | 'end') => [
    ...layout[pin].filter((id) => exists.has(id)),
    ...fresh.filter((column) => column.pin === pin).map((column) => column.id),
  ];
  return {
    order,
    widths: layout.widths,
    hidden: [
      ...layout.hidden.filter((id) => exists.has(id)),
      ...fresh.filter((column) => column.hidden).map((column) => column.id),
    ],
    start: pinned('start'),
    end: pinned('end'),
  };
}

/** A column the state does not know goes after the column it follows in the definitions. */
function placeAfterNeighbour(ids: readonly string[], order: readonly string[], id: string): number {
  for (let at = ids.indexOf(id) - 1; at >= 0; at--) {
    const place = order.indexOf(ids[at] as string);
    if (place >= 0) return place + 1;
  }
  return 0;
}

const clamp = (width: number, column: LayoutColumn) =>
  Math.round(
    Math.min(
      Math.max(width, column.minWidth ?? MIN_WIDTH),
      column.maxWidth ?? Number.MAX_SAFE_INTEGER,
    ),
  );

const share = (width: Width | undefined) =>
  typeof width === 'number' ? 0 : Number.parseFloat(width ?? '1');

/** Gives each column its share of what is left. One held by its bounds leaves the split, and the rest share again. */
function splitShares(
  columns: readonly LayoutColumn[],
  left: number,
  result: Map<string, number>,
): void {
  const shares = columns.reduce((sum, column) => sum + share(column.width), 0);
  const wanted = (column: LayoutColumn) => Math.floor((left * share(column.width)) / shares);
  const held = columns.filter((column) => clamp(wanted(column), column) !== wanted(column));
  let taken = 0;
  for (const column of held.length > 0 ? held : columns) {
    const width = clamp(wanted(column), column);
    result.set(column.id, width);
    taken += width;
  }
  if (held.length === 0) return;
  const rest = columns.filter((column) => !held.includes(column));
  splitShares(rest, left - taken, result);
}

/** Widths in px. A column with a share splits what the exact ones leave, down to its least width. */
export function widthsOf(
  columns: readonly LayoutColumn[],
  widths: Readonly<Record<string, number>>,
  room: number,
): ReadonlyMap<string, number> {
  const result = new Map<string, number>();
  let left = room;
  const flexible: LayoutColumn[] = [];
  for (const column of columns) {
    const exact =
      widths[column.id] ?? (typeof column.width === 'number' ? column.width : undefined);
    if (exact === undefined) {
      flexible.push(column);
      continue;
    }
    result.set(column.id, clamp(exact, column));
    left -= clamp(exact, column);
  }
  splitShares(flexible, left, result);
  return result;
}

/** Pins are let go from the inside when they would leave too little room, so a narrow screen can still scroll. */
function fitting(ids: readonly string[], widthOf: (id: string) => number, room: number) {
  const kept: string[] = [];
  let used = 0;
  for (const id of ids) {
    used += widthOf(id);
    if (used > room) break;
    kept.push(id);
  }
  return kept;
}

/** Orders, hides, sizes and pins the columns. fixed columns, such as the checkboxes, never leave their edge. */
export function arrange<C extends LayoutColumn>(
  columns: readonly C[],
  layout: ColumnLayout,
  room: number,
): Arrangement<C> {
  const byId = new Map(columns.map((column) => [column.id, column]));
  const shown = layout.order.filter((id) => byId.has(id) && !layout.hidden.includes(id));
  const widths = widthsOf(
    shown.map((id) => byId.get(id) as C),
    layout.widths,
    room,
  );
  const widthOf = (id: string) => widths.get(id) ?? 0;
  const visible = (ids: readonly string[]) => ids.filter((id) => shown.includes(id));
  const start = fitting(visible(layout.start), widthOf, room * PINNED_SHARE);
  const used = start.reduce((sum, id) => sum + widthOf(id), 0);
  const end = fitting(visible(layout.end).reverse(), widthOf, room * PINNED_SHARE - used).reverse();
  const loose = shown.filter((id) => !start.includes(id) && !end.includes(id));
  const placed: PlacedColumn<C>[] = [];
  let offset = 0;
  const place = (ids: readonly string[], zone: Zone) => {
    for (const id of ids) {
      placed.push({ column: byId.get(id) as C, zone, width: widthOf(id), offset, inset: offset });
      offset += widthOf(id);
    }
  };
  place(start, 'start');
  place(loose, 'centre');
  place(end, 'end');
  for (const one of placed) if (one.zone === 'end') one.inset = offset - one.offset - one.width;
  return { columns: placed, width: offset };
}

/** The centre columns in view: the index of the first and the one after the last. */
export function columnWindow(
  { columns }: Arrangement<unknown>,
  scrolled: number,
  room: number,
  overscan: number,
): [number, number] {
  let from = columns.length;
  let to = 0;
  columns.forEach((one, index) => {
    if (one.zone !== 'centre') return;
    if (one.offset + one.width < scrolled - overscan || one.offset > scrolled + room + overscan)
      return;
    from = Math.min(from, index);
    to = index + 1;
  });
  return [Math.min(from, to), to];
}

const without = (ids: readonly string[], id: string) => ids.filter((one) => one !== id);

/** Moves a column beside another one. It takes the pin of the place it lands in. */
export function moveColumn(
  layout: ColumnLayout,
  id: string,
  target: string,
  side: 'before' | 'after',
): ColumnLayout {
  if (id === target) return layout;
  const beside = (ids: readonly string[]) => {
    const rest = without(ids, id);
    rest.splice(rest.indexOf(target) + (side === 'after' ? 1 : 0), 0, id);
    return rest;
  };
  const pinned = (ids: readonly string[]) =>
    ids.includes(target) ? beside(ids) : without(ids, id);
  return {
    ...layout,
    order: beside(layout.order),
    start: pinned(layout.start),
    end: pinned(layout.end),
  };
}

/** Moves columns together, in the order given. Each takes the pin of the place it lands in. */
export function moveColumns(
  layout: ColumnLayout,
  ids: readonly string[],
  target: string,
  side: 'before' | 'after',
): ColumnLayout {
  const [first, ...rest] = ids;
  if (first === undefined || ids.includes(target)) return layout;
  let next = moveColumn(layout, first, target, side);
  let last = first;
  for (const id of rest) {
    next = moveColumn(next, id, last, 'after');
    last = id;
  }
  return next;
}

/** Pins a column at the inner side of an edge, or lets it go. */
export function pinColumn(
  layout: ColumnLayout,
  id: string,
  pin: 'start' | 'end' | undefined,
): ColumnLayout {
  const start = without(layout.start, id);
  const end = without(layout.end, id);
  if (pin === 'start') start.push(id);
  if (pin === 'end') end.unshift(id);
  return { ...layout, start, end };
}

export const setHidden = (layout: ColumnLayout, id: string, hidden: boolean): ColumnLayout => ({
  ...layout,
  hidden: hidden ? [...without(layout.hidden, id), id] : without(layout.hidden, id),
});

/** Sets one width and holds the others where they are, so the edge under the pointer follows the pointer. */
export function resizeColumn(
  layout: ColumnLayout,
  arrangement: Arrangement<LayoutColumn>,
  id: string,
  width: number,
): ColumnLayout {
  const widths: Record<string, number> = { ...layout.widths };
  for (const one of arrangement.columns.filter(({ column }) => !column.fixed))
    widths[one.column.id] = one.column.id === id ? clamp(width, one.column) : one.width;
  return { ...layout, widths };
}

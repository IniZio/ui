import type { Arrangement, PlacedColumn } from './engine/columns.ts';
import { slices } from './engine/layout.ts';
import type { Column } from './column.ts';

/** One td of every row: a column, a gap that stands in for columns not drawn, or the room left at the end. */
export type Slot<R> =
  | {
      gap: false;
      column: Column<R>;
      index: number;
      zone: PlacedColumn<Column<R>>['zone'];
      edge: boolean;
    }
  | { gap: true; from: number; to: number; id: string };

const FILL = 'fill';

/** The columns to draw, with what stands in for the rest. */
export function slotsOf<R>(
  { columns }: Arrangement<Column<R>>,
  [from, to]: [number, number],
  extra: readonly number[],
): Slot<R>[] {
  const pinned = columns.flatMap((one, index) => (one.zone === 'centre' ? [] : [index]));
  const slots = slices(columns.length, from, to, [...pinned, ...extra]).map((slice): Slot<R> => {
    if (slice.gap) return { ...slice, id: `gap-${slice.from}` };
    const { column, zone } = columns[slice.index] as PlacedColumn<Column<R>>;
    const neighbour = columns[slice.index + (zone === 'start' ? 1 : -1)];
    const edge = zone !== 'centre' && neighbour?.zone !== zone;
    return { gap: false, column, index: slice.index, zone, edge };
  });
  const end = slots.findIndex((slot) => !slot.gap && slot.zone === 'end');
  const fill: Slot<R> = { gap: true, from: 0, to: 0, id: FILL };
  return slots.toSpliced(end < 0 ? slots.length : end, 0, fill);
}

/** Names what the slots draw, so the rows are drawn again only when it changes, and not for a width. */
export const slotsKey = <R>(slots: readonly Slot<R>[]) =>
  slots
    .map((slot) =>
      slot.gap ? `${slot.id}-${slot.to}` : `${slot.column.id}:${slot.zone}:${slot.edge}`,
    )
    .join();

function widthOf<R>(slot: Slot<R>, arrangement: Arrangement<Column<R>>, room: number): number {
  if (!slot.gap) return arrangement.columns[slot.index]?.width ?? 0;
  if (slot.id === FILL) return Math.max(0, room - arrangement.width);
  return arrangement.columns.slice(slot.from, slot.to).reduce((sum, one) => sum + one.width, 0);
}

/**
 * Writes the widths and the places of pinned cells to the page. It goes through the CSSOM, never a
 * style attribute, so it passes a strict content security policy, and a resize runs it on every move
 * of the pointer without drawing a row again.
 */
export function applyWidths<R>(
  table: HTMLTableElement,
  slots: readonly Slot<R>[],
  arrangement: Arrangement<Column<R>>,
  room: number,
) {
  const cols = table.querySelectorAll<HTMLElement>(':scope > colgroup > col');
  slots.forEach((slot, at) => {
    const col = cols[at];
    if (col) col.style.width = `${widthOf(slot, arrangement, room)}px`;
  });
  table.style.width = `${Math.max(room, arrangement.width)}px`;
  const insets = new Map(arrangement.columns.map((one) => [one.column.id, `${one.inset}px`]));
  for (const cell of table.querySelectorAll<HTMLElement>('[data-pin]')) {
    const inset = insets.get(cell.dataset.col ?? '') ?? '';
    const side = cell.dataset.pin === 'start' ? 'insetInlineStart' : 'insetInlineEnd';
    const other = side === 'insetInlineStart' ? 'insetInlineEnd' : 'insetInlineStart';
    if (cell.style[side] !== inset) cell.style[side] = inset;
    if (cell.style[other]) cell.style[other] = '';
  }
}

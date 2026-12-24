import { cutGaps, type Bands } from './engine/bands.ts';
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
  bands: Bands,
): Slot<R>[] {
  const pinned = columns.flatMap((one, index) => (one.zone === 'centre' ? [] : [index]));
  const drawn = cutGaps(slices(columns.length, from, to, [...pinned, ...extra]), bands);
  const slots = drawn.map((slice): Slot<R> => {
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

/** Writes how far down each head row sticks, and where the name of a band stays while its columns scroll under the pinned ones. */
function placeBands<R>(
  table: HTMLTableElement,
  arrangement: Arrangement<Column<R>>,
  { depth }: Bands,
) {
  // The style sheet has 0 for both, so a table with no bands gets nothing written on it.
  table.style.setProperty('--os-data-table-bands', depth > 0 ? String(depth) : null);
  [...(table.tHead?.rows ?? [])].slice(1).forEach((row, at) => {
    row.style.setProperty('--os-data-table-over', String(at + 1));
  });
  if (depth === 0) return;
  const pinned = arrangement.columns.filter((one) => one.zone === 'start');
  const clear = `${pinned.reduce((sum, one) => sum + one.width, 0)}px`;
  for (const name of table.querySelectorAll<HTMLElement>('[data-band]:not([data-pin]) > * > *'))
    if (name.style.insetInlineStart !== clear) name.style.insetInlineStart = clear;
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
  bands: Bands,
) {
  const cols = table.querySelectorAll<HTMLElement>(':scope > colgroup > col');
  slots.forEach((slot, at) => {
    const col = cols[at];
    if (col) col.style.width = `${widthOf(slot, arrangement, room)}px`;
  });
  table.style.width = `${Math.max(room, arrangement.width)}px`;
  placeBands(table, arrangement, bands);
  placePins(table, arrangement);
}

/** Writes how far from its edge each pinned cell sticks. A band pinned at the end sticks by its last column. */
function placePins<R>(table: HTMLTableElement, { columns }: Arrangement<Column<R>>) {
  const places = new Map(columns.map((one, at) => [one.column.id, at]));
  for (const cell of table.querySelectorAll<HTMLTableCellElement>('[data-pin]')) {
    const first = places.get(cell.dataset.col ?? '') ?? -1;
    const atStart = cell.dataset.pin === 'start';
    const placed = columns[atStart ? first : first + cell.colSpan - 1];
    const inset = placed ? `${placed.inset}px` : '';
    writeInset(cell, 'insetInlineStart', atStart ? inset : '');
    writeInset(cell, 'insetInlineEnd', atStart ? '' : inset);
  }
}

function writeInset(cell: HTMLElement, side: 'insetInlineStart' | 'insetInlineEnd', to: string) {
  if (cell.style[side] !== to) cell.style[side] = to;
}

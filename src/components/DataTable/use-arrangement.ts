import { useMemo } from 'react';
import type { Column } from './column.ts';
import { bandsOf, type Bands } from './engine/bands.ts';
import { arrange, resolveLayout, type Arrangement } from './engine/columns.ts';
import type { ColumnLayout } from './engine/types.ts';
import type { ListColumns } from './Rows';

const NARROW = 640;
/** The share of a narrow table that a pinned column may take. */
const NARROW_PIN = 0.4;

/** The least width of the column that holds group names, and what each level adds for its indent. */
const GROUP_LEAST = 200;
const GROUP_STEP = 20;

type Columns<R> = ReadonlyMap<string, Column<R>>;

function partColumn<R>(
  part: NonNullable<Column<R>['part']>,
  header: string,
  width: number,
): Column<R> {
  return {
    id: `$${part}`,
    part,
    header,
    name: header,
    width,
    minWidth: width,
    fixed: true,
    type: 'text',
    align: 'start',
    searchable: false,
    read: () => undefined,
    text: () => '',
    formatted: () => '',
  };
}

/** The columns a list row shows, or undefined where the table stays a table. */
function listColumns<R>(columns: Columns<R>, narrow: boolean): ListColumns<R> | undefined {
  const all = [...columns.values()];
  if (!narrow || !all.some((column) => column.phone)) return undefined;
  return {
    title: all.find((column) => column.phone === 'title') ?? all[0],
    meta: all.filter((column) => column.phone === 'meta'),
    end: all.find((column) => column.phone === 'end'),
  };
}

/** On a narrow table one column at most stays pinned, over a share of the width. With none pinned it is the first, so a row keeps its name. */
function narrowed<R>(layout: ColumnLayout, columns: Columns<R>, width: number): ColumnLayout {
  const first = layout.order.filter((id) => !layout.hidden.includes(id)).slice(0, 1);
  const start = layout.start.length > 0 ? layout.start.slice(0, 1) : first;
  const most = Math.round(width * NARROW_PIN);
  const widths = { ...layout.widths };
  for (const id of start) {
    const own = widths[id] ?? columns.get(id)?.width;
    widths[id] = typeof own === 'number' ? Math.min(own, most) : most;
  }
  return { ...layout, start, end: [], widths };
}

export type Parts = { select: boolean; detail: boolean; menu: boolean };

export type Arranged<R> = {
  /** The layout of the product's columns, with every one named. */
  layout: ColumnLayout;
  /** What is on screen, the table's own columns with it. */
  shown: Arrangement<Column<R>>;
  /** The bands over the columns on screen. A list row below 640px has none. */
  bands: Bands;
  list: ListColumns<R> | undefined;
  /** Places a layout that is not saved yet. */
  place: (layout: ColumnLayout) => Arrangement<Column<R>>;
};

const idsOf = <R>(columns: readonly Column<R>[]) => columns.map((column) => column.id);

/** Puts the table's own columns at the edges of the product's. */
export function useArrangement<R>(
  columns: Columns<R>,
  state: ColumnLayout,
  parts: Parts,
  levels: number,
  width: number,
  coarse: boolean,
): Arranged<R> {
  const { select, detail, menu } = parts;
  return useMemo(() => {
    const before: Column<R>[] = [];
    if (select) before.push(partColumn('select', 'Select', coarse ? 48 : 42));
    if (detail) before.push(partColumn('detail', 'Details', coarse ? 44 : 32));
    const after: Column<R>[] = menu ? [partColumn('menu', 'Actions', coarse ? 44 : 32)] : [];
    const narrow = width < NARROW;
    const list = listColumns(columns, narrow);
    const layout = resolveLayout([...columns.values()], state);
    const listColumn: Column<R> = { ...partColumn('list', 'Rows', 0), width: '1fr', fixed: false };
    const middle = list ? [listColumn] : [...columns.values()];
    const place = (from: ColumnLayout) => {
      const own = narrow && !list ? narrowed(from, columns, width) : from;
      const order = list ? idsOf(middle) : own.order;
      // Group names sit in the first column, which may be a narrow one, so it gets room for them.
      const start = [...own.start, ...order].find((id) => !own.hidden.includes(id));
      const least = (column: Column<R>) =>
        Math.max(column.minWidth ?? 0, GROUP_LEAST + levels * GROUP_STEP);
      const roomy = middle.map((column) =>
        levels > 0 && column.id === start ? { ...column, minWidth: least(column) } : column,
      );
      return arrange(
        [...before, ...roomy, ...after],
        {
          ...own,
          order: [...idsOf(before), ...order, ...idsOf(after)],
          start: [...idsOf(before), ...own.start],
          end: [...own.end, ...idsOf(after)],
        },
        width,
      );
    };
    const shown = place(layout);
    return { layout, shown, bands: bandsOf(shown.columns), list, place };
  }, [columns, state, width, coarse, levels, select, detail, menu]);
}

import type { Column } from './column.ts';
import { pinColumn, setHidden } from './engine/columns.ts';
import { nextSort } from './engine/state.ts';
import type { ColumnLayout } from './engine/types.ts';
import type { HeadCalls } from './Head';
import type { useColumnGestures } from './use-column-gestures.ts';
import type { TableState } from './use-table-state.ts';
import { useStable } from './use-stable.ts';

type Options<R> = {
  table: TableState;
  columns: ReadonlyMap<string, Column<R>>;
  layout: ColumnLayout;
  gestures: ReturnType<typeof useColumnGestures<R>>;
  toggleAll: () => void;
  openMenu: (key: string | undefined) => void;
  filter: (column: string) => void;
};

/** What the column heads and their menus do. */
export function useHeadCalls<R>(options: Options<R>): HeadCalls {
  const { table, columns, layout, gestures, toggleAll, openMenu, filter } = options;
  const { state, change } = table;
  const sort = (column: string, add: boolean) => {
    if (columns.get(column)?.sortable === false) return;
    change({ sort: nextSort(state.sort, column, add) });
  };
  return useStable({
    sort,
    setSort(column, direction, add) {
      const rest = add ? state.sort.filter((rule) => rule.column !== column) : [];
      change({ sort: direction ? [...rest, { column, direction }] : rest });
    },
    group: (column, on) =>
      change({
        groupBy: on ? [...state.groupBy, column] : state.groupBy.filter((one) => one !== column),
      }),
    filter,
    pin: (column, pin) => change({ columns: pinColumn(layout, column, pin) }),
    hide: (column) => change({ columns: setHidden(layout, column, true) }),
    nudge: gestures.nudge,
    fit: gestures.fit,
    openMenu,
    toggleAll,
    press(column, add) {
      if (!gestures.dragged.current) sort(column, add);
    },
    resizeFrom: gestures.resizeFrom,
    dragFrom: gestures.dragFrom,
    dragBand: gestures.dragBand,
  } satisfies HeadCalls);
}

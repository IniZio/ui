import { useLayoutEffect, useRef, useState, type FocusEvent, type RefObject } from 'react';
import type { Column } from './column.ts';
import type { Arrangement } from './engine/columns.ts';
import type { Model } from './engine/model.ts';
import { focusTarget, type Spot } from './keys.ts';
import type { Viewport } from './use-viewport.ts';

const HEAD = '$head';

/** The cell that is the tab stop, by the key of its row and the id of its column, with where both were last. */
type Active = { key: string; index: number; column: string; place: number };

export type FocusApi = {
  spot: Spot;
  column: string;
  /** Moves focus to a cell and scrolls it into view. */
  go: (to: Spot) => void;
  /** Gives focus back to the active cell once the page is drawn. */
  back: () => void;
  onFocus: (event: FocusEvent<HTMLTableElement>) => void;
  onBlur: (event: FocusEvent<HTMLTableElement>) => void;
};

type Options<R> = {
  table: RefObject<HTMLTableElement | null>;
  model: Model<R>;
  arrangement: Arrangement<Column<R>>;
  viewport: () => Viewport;
  /** Focus went to another row, or left the table. */
  onLeaveRow: (key: string | undefined) => void;
};

function cellOf(table: HTMLTableElement, key: string, column: string): HTMLElement | null {
  const row =
    key === HEAD
      ? table.tHead?.rows[0]
      : table.querySelector(`:scope > tbody > tr[data-key="${CSS.escape(key)}"]`);
  if (!row) return null;
  return (
    row.querySelector<HTMLElement>(`:scope > [data-col="${CSS.escape(column)}"]`) ??
    row.querySelector<HTMLElement>(':scope > [data-col]')
  );
}

/** Where the active row is now. A row that is gone leaves focus at its place. */
function rowNow<R>(model: Model<R>, active: Active | undefined): number {
  const { rows } = model.layout();
  if (!active) return rows > 0 ? 0 : -1;
  if (active.key === HEAD) return -1;
  if (model.view(active.index)?.key === active.key) return active.index;
  return model.find(active.key) ?? Math.min(active.index, rows - 1);
}

export function useFocus<R>(options: Options<R>): FocusApi {
  const { table, model, arrangement, viewport, onLeaveRow } = options;
  const [active, setActive] = useState<Active | undefined>(undefined);
  const wanted = useRef(false);
  /** Focus is in the table. It stays true when the focused row is taken away, which is how the loss is seen. */
  const inside = useRef(false);
  const { columns } = arrangement;
  const row = rowNow(model, active);
  const found = columns.findIndex((one) => one.column.id === active?.column);
  const last = Math.min(active?.place ?? 0, columns.length - 1);
  const column = Math.max(0, found < 0 ? last : found);
  const columnId = columns[column]?.column.id ?? '';
  const key = row < 0 ? HEAD : (model.view(row)?.key ?? HEAD);

  useLayoutEffect(() => {
    const element = table.current;
    const lost = inside.current && document.activeElement === document.body;
    if (!element || !(wanted.current || lost)) return;
    wanted.current = false;
    const cell = cellOf(element, key, columnId);
    if (cell) focusTarget(cell).focus({ preventScroll: true });
  });

  const enter = (cell: HTMLElement) => {
    const line = cell.closest('tr');
    const inHead = line?.parentElement?.tagName === 'THEAD';
    const next = inHead ? HEAD : line?.dataset.key;
    const id = cell.dataset.col;
    if (next === undefined || id === undefined) return;
    onLeaveRow(next);
    if (next === active?.key && id === active.column) return;
    const index = inHead ? -1 : Number(line?.getAttribute('aria-rowindex')) - 2;
    const place = columns.findIndex((one) => one.column.id === id);
    setActive({ key: next, index, column: id, place });
  };

  return {
    spot: { row, column },
    column: columnId,
    go(to) {
      const next = to.row < 0 ? HEAD : model.view(to.row)?.key;
      const id = columns[to.column]?.column.id;
      if (next === undefined || id === undefined) return;
      wanted.current = true;
      setActive({ key: next, index: to.row, column: id, place: to.column });
      viewport().reveal(to.row, to.column);
    },
    back() {
      wanted.current = true;
      setActive((now) => ({ ...(now ?? { key, index: row, column: columnId, place: column }) }));
    },
    onFocus(event) {
      inside.current = true;
      const cell = event.target.closest<HTMLElement>('[data-col]');
      if (cell?.closest('table') === event.currentTarget) enter(cell);
    },
    onBlur(event) {
      const to = event.relatedTarget;
      if (to instanceof Node && event.currentTarget.contains(to)) return;
      // A row taken off the page blurs as it goes, and its focus is put back. A press elsewhere is a real leave.
      if (to === null && !event.target.isConnected) return;
      inside.current = false;
      onLeaveRow(undefined);
    },
  };
}

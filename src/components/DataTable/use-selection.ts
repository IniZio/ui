import { useMemo, useRef } from 'react';
import { ID_LIMIT, type Model, type ViewRow } from './engine/model.ts';
import {
  isSelected,
  groupMarks,
  mark,
  NO_SELECTION,
  scopeOf,
  selectAll,
  selectedCount,
  setSelected,
} from './engine/selection.ts';
import type { Mark } from './engine/selection.ts';
import type { RowSelection } from './engine/types.ts';
import type { TableState } from './use-table-state.ts';

export type { Mark };

export type SelectionApi<R> = {
  count: number;
  /** What the checkbox on the head shows. */
  head: Mark;
  markOf: (view: ViewRow<R>) => Mark;
  /** Selects one row or one group, or with extend every row from the last one picked. */
  pick: (index: number, extend: boolean) => void;
  all: () => void;
  toggleAll: () => void;
  clear: () => void;
};

type Options<R> = {
  mode: 'single' | 'multiple' | undefined;
  table: TableState;
  model: Model<R>;
  say: (text: string) => void;
};

export function useSelection<R>({ mode, table, model, say }: Options<R>): SelectionApi<R> {
  const { selection } = table.state;
  /** The row a Shift range starts from, and what was selected before the range. */
  const anchor = useRef<{ key: string; before: RowSelection } | undefined>(undefined);
  const latest = useRef(0);
  const ids = new Set(selection.ids);
  const count = selectedCount(selection);
  const total = model.total();
  const set = (next: RowSelection) => table.change({ selection: next });
  const has = (id: string) => isSelected(selection, ids, id);

  const marks = useMemo(
    () => groupMarks(selection, model.known()),
    [selection, model, model.version()],
  );
  const markGroup = (view: ViewRow<R> & { kind: 'group' }): Mark => {
    const under = selection.ids.length > 0 ? model.leaves(view.path, view.count) : undefined;
    if (!under) return marks(view.path, view.count);
    const inIds = mark(under.filter((id) => ids.has(id)).length, view.count);
    if (selection.mode === 'include' || inIds === 'some') return inIds;
    return inIds === 'all' ? 'none' : 'all';
  };

  const markOf = (view: ViewRow<R>): Mark => {
    if (view.kind === 'group') return markGroup(view);
    return view.kind === 'row' && has(view.key) ? 'all' : 'none';
  };

  /** Keeps the answer of the last gesture only, since ids can come from a server. */
  const later = async (
    work: Promise<readonly string[]>,
    use: (found: readonly string[]) => void,
  ) => {
    const turn = (latest.current += 1);
    try {
      const found = await work;
      if (turn === latest.current) use(found);
    } catch {
      say(
        `These rows could not be selected. One range holds ${ID_LIMIT.toLocaleString('en')} rows at most.`,
      );
    }
  };

  const extendTo = (index: number) => {
    const from = anchor.current && model.find(anchor.current.key);
    if (!anchor.current || from === undefined) return pickOne(index);
    const { before } = anchor.current;
    const range = model.idsBetween(Math.min(from, index), Math.max(from, index));
    void later(range, (found) => set(setSelected(before, found, true)));
  };

  const pickGroup = (view: ViewRow<R> & { kind: 'group' }) => {
    const on = markGroup(view) !== 'all';
    void later(model.idsUnder(view.path, view.count), (found) =>
      set(setSelected(table.now().selection, found, on)),
    );
  };

  const pickOne = (index: number) => {
    const view = model.view(index);
    if (view?.kind === 'group' && mode === 'multiple') return pickGroup(view);
    if (view?.kind !== 'row') return;
    latest.current += 1;
    const on = !has(view.key);
    const next =
      mode === 'single'
        ? { ...NO_SELECTION, ids: on ? [view.key] : [] }
        : setSelected(selection, [view.key], on);
    anchor.current = { key: view.key, before: next };
    set(next);
  };

  const all = () => {
    if (mode !== 'multiple' || total === undefined) return;
    const { filter, search } = table.now();
    set(selectAll(scopeOf(filter, search), total));
  };
  const clear = () => {
    latest.current += 1;
    set(NO_SELECTION);
  };
  const head =
    selection.mode === 'exclude' ? mark(count, selection.count) : mark(count, total ?? count + 1);

  return {
    count,
    head,
    markOf,
    pick: (index, extend) => {
      if (!mode) return;
      if (extend && mode === 'multiple') extendTo(index);
      else pickOne(index);
    },
    all,
    toggleAll: () => (head === 'all' ? clear() : all()),
    clear,
  };
}

import { useRef, useState } from 'react';
import { afterScopeChange, scopeOf } from './engine/selection.ts';
import { EMPTY_STATE } from './engine/state.ts';
import type { DataTableState } from './engine/types.ts';

export type StateProps = {
  /** The parts of the state the product keeps. A part left out is the table's own. */
  state?: Partial<DataTableState>;
  /** What the parts the table keeps start as. */
  defaultState?: Partial<DataTableState>;
  /** Called with the whole state after any change, to keep it or save it. */
  onStateChange?: (state: DataTableState) => void;
};

/** What else a change means: a new filter ends a select all of the old result, and a new order starts at the first page. */
function follow(before: DataTableState, after: DataTableState): DataTableState {
  const next = { ...after };
  const scoped = before.filter !== after.filter || before.search !== after.search;
  if (scoped)
    next.selection = afterScopeChange(after.selection, scopeOf(after.filter, after.search));
  if (scoped || before.sort !== after.sort || before.groupBy !== after.groupBy) next.page = 0;
  if (before.groupBy !== after.groupBy) next.expanded = [];
  return next;
}

export type TableState = {
  state: DataTableState;
  /** The state after every change so far, also before React has drawn it. */
  now: () => DataTableState;
  change: (patch: Partial<DataTableState>) => void;
};

export function useTableState({ state, defaultState, onStateChange }: StateProps): TableState {
  const [own, setOwn] = useState<DataTableState>(() => ({ ...EMPTY_STATE, ...defaultState }));
  const merged = { ...own, ...state };
  const latest = useRef(merged);
  latest.current = merged;
  const change = (patch: Partial<DataTableState>) => {
    const next = follow(latest.current, { ...latest.current, ...patch });
    latest.current = next;
    setOwn(next);
    onStateChange?.(next);
  };
  return { state: merged, now: () => latest.current, change };
}

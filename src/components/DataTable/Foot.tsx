import { useRef, type ReactNode } from 'react';
import { Button } from '../Button';
import { EmptyState } from '../EmptyState';
import { Pager } from '../Pager';
import { SelectionBar } from '../SelectionBar';
import type { Model } from './engine/model.ts';
import { isPartial, scopeOf, selectAll } from './engine/selection.ts';
import { NO_FILTER } from './engine/state.ts';
import type { RowSelection } from './engine/types.ts';
import type { SelectionApi } from './use-selection.ts';
import type { TableState } from './use-table-state.ts';
import s from './DataTable.module.css';

const figure = (count: number) => count.toLocaleString('en');

const isFiltered = ({ state }: TableState) =>
  state.filter.rules.length > 0 || state.search.trim() !== '';

/** What shows in place of the rows when there are none. */
export function Nothing({ table, empty }: { table: TableState; empty: ReactNode }) {
  if (!isFiltered(table)) return empty ?? <EmptyState title="No rows yet" />;
  return (
    <EmptyState
      glyph="search"
      title="No rows match"
      text="Change the filters or the search to see more."
      action={
        <Button onClick={() => table.change({ filter: NO_FILTER, search: '' })}>
          Clear filters
        </Button>
      }
    />
  );
}

type FootProps<R> = {
  table: TableState;
  model: Model<R>;
  picks: SelectionApi<R>;
  pageSize: number | undefined;
  actions: ((selection: RowSelection, count: number) => ReactNode) | undefined;
};

/** The line under the table: what is selected and what can be done with it, or else the pages or the count. */
export function Foot<R>(props: FootProps<R>) {
  const { table, model, picks, pageSize } = props;
  const total = model.total();
  const whole = useRef(total);
  if (!isFiltered(table) && total !== undefined) whole.current = total;
  if (picks.count > 0) return <Selected {...props} whole={whole.current} />;
  if (pageSize) return <Pages table={table} length={model.length()} pageSize={pageSize} />;
  return (
    <div className={s.foot}>
      {total !== undefined && (
        <span className={s.count}>
          {figure(total)} {total === 1 ? 'row' : 'rows'}
        </span>
      )}
    </div>
  );
}

function Selected<R>({
  table,
  picks,
  actions,
  whole,
}: FootProps<R> & { whole: number | undefined }) {
  const { selection } = table.state;
  return (
    <SelectionBar
      className={s.foot}
      count={picks.count}
      onClear={picks.clear}
      clearLabel="Clear selection (Esc)"
    >
      {isPartial(selection) && whole !== undefined && (
        <Button
          size="sm"
          variant="quiet"
          onClick={() => table.change({ selection: selectAll(scopeOf(NO_FILTER, ''), whole) })}
        >
          Select all {figure(whole)} rows
        </Button>
      )}
      {actions?.(selection, picks.count)}
    </SelectionBar>
  );
}

function Pages({
  table,
  length,
  pageSize,
}: {
  table: TableState;
  length: number;
  pageSize: number;
}) {
  const { page } = table.state;
  const from = page * pageSize;
  const to = Math.min(length, from + pageSize);
  return (
    <div className={s.foot}>
      <Pager
        className={s.pager}
        label={length === 0 ? '0 rows' : `${figure(from + 1)}-${figure(to)} of ${figure(length)}`}
        hasPrevious={page > 0}
        hasNext={to < length}
        onPrevious={() => table.change({ page: page - 1 })}
        onNext={() => table.change({ page: page + 1 })}
      />
    </div>
  );
}

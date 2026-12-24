import { memo, useLayoutEffect, useRef, type ReactNode } from 'react';
import { Button } from '../Button';
import { Checkbox } from '../Checkbox';
import { Icon } from '../Icon';
import { Skeleton } from '../Skeleton';
import { CellMenu } from './CellMenu';
import { canEdit, totalText, type Column } from './column.ts';
import { Editor, type EditorCalls } from './Editor';
import type { ViewRow } from './engine/model.ts';
import type { GroupValue } from './engine/types.ts';
import { rove } from './keys.ts';
import type { Slot } from './slots.ts';
import type { Editing } from './use-editing.ts';
import type { Mark } from './use-selection.ts';
import s from './DataTable.module.css';

export type RowCalls = {
  toggleOpen: (index: number) => void;
  toggleDetail: (index: number) => void;
  pick: (index: number, extend: boolean) => void;
  openMenu: (key: string | undefined) => void;
  measure: (id: string, height: number) => void;
};

/** What is the same for every row, so a row can be compared by reference. */
export type RowShared<R> = {
  slots: readonly Slot<R>[];
  /** How many rows of bands the head has, which count before the rows of the body. */
  bands: number;
  /** The columns a list row below 640px shows, or undefined where rows stay rows. */
  list: ListColumns<R> | undefined;
  columns: ReadonlyMap<string, Column<R>>;
  rowMenu: ((row: R) => ReactNode) | undefined;
  detail: ((row: R) => ReactNode) | undefined;
  nameOf: (row: R) => string;
  selectable: boolean;
  editable: boolean;
  tree: boolean;
  /** The column that holds group names and the tree. */
  lead: string | undefined;
  calls: RowCalls & EditorCalls;
  id: string;
};

export type ListColumns<R> = {
  title: Column<R> | undefined;
  meta: readonly Column<R>[];
  end: Column<R> | undefined;
};

export type RowProps<R> = {
  view: ViewRow<R>;
  shared: RowShared<R>;
  /** The column that holds focus, when it is in this row. */
  active: string | undefined;
  marked: Mark;
  editing: Editing | undefined;
  held: boolean;
  detailOpen: boolean;
  menuOpen: boolean;
  stuck: number;
  width: number;
};

type CellProps<R> = RowProps<R> & { column: Column<R> };

const flag = (on: boolean) => (on ? '' : undefined);

/** Room for rows that are not drawn. */
export function GapRow({ height, span }: { height: number; span: number }) {
  const row = useRef<HTMLTableRowElement>(null);
  useLayoutEffect(() => {
    if (row.current) row.current.style.height = `${height}px`;
  }, [height]);
  return (
    <tr ref={row} className={s.gap} aria-hidden="true">
      <td colSpan={span} />
    </tr>
  );
}

const SKELETONS = ['long', 'full', 'short', 'long', 'short'] as const;

function groupName<R>(columns: ReadonlyMap<string, Column<R>>, id: string, value: GroupValue) {
  if (value === null) return 'None';
  return columns.get(id)?.formatted(value) ?? String(value);
}

function OpenButton({ open, name, onClick }: { open: boolean; name: string; onClick: () => void }) {
  return (
    <button
      type="button"
      className={s.open}
      data-open={flag(open)}
      aria-label={`${open ? 'Collapse' : 'Expand'} ${name}`}
      tabIndex={-1}
      data-anchor=""
      onClick={onClick}
    >
      <Icon name="chevron-down" />
    </button>
  );
}

function GroupLabel<R>({
  view,
  shared,
}: {
  view: ViewRow<R> & { kind: 'group' };
  shared: RowShared<R>;
}) {
  const name = groupName(shared.columns, view.column, view.value);
  return (
    <span className={s.group}>
      <OpenButton
        open={view.open}
        name={name}
        onClick={() => shared.calls.toggleOpen(view.index)}
      />
      <span className={s.groupName}>{name}</span>
      <span className={s.count}>{view.count.toLocaleString('en')}</span>
    </span>
  );
}

function valueCell<R>(column: Column<R>, row: R): ReactNode {
  const text = column.text(row);
  if (!column.cell) return text;
  return column.cell({ value: column.read(row), row, text });
}

function ListRow<R>({ row, list }: { row: R; list: ListColumns<R> }) {
  const meta = list.meta.filter((column) => column.text(row) !== '');
  return (
    <span className={s.listRow}>
      <span className={s.listTitle}>{list.title && valueCell(list.title, row)}</span>
      {list.end && <span className={s.listEnd}>{valueCell(list.end, row)}</span>}
      <span className={s.listMeta}>
        {meta.map((column) => (
          <span key={column.id}>{valueCell(column, row)}</span>
        ))}
      </span>
    </span>
  );
}

type RowView<R> = ViewRow<R> & { kind: 'row' };

function DataCell<R>({ view, shared, column, editing }: CellProps<R> & { view: RowView<R> }) {
  const { row } = view;
  if (editing?.column === column.id)
    return (
      <Editor
        column={column}
        row={row}
        editing={editing}
        calls={shared.calls}
        rowName={shared.nameOf(row)}
        id={`${shared.id}-error`}
      />
    );
  if (!shared.tree || column.id !== shared.lead) return valueCell(column, row);
  return (
    <span className={s.group}>
      {view.open === undefined ? (
        <span className={s.leaf} />
      ) : (
        <OpenButton
          open={view.open}
          name={shared.nameOf(row)}
          onClick={() => shared.calls.toggleOpen(view.index)}
        />
      )}
      <span className={s.text}>{valueCell(column, row)}</span>
    </span>
  );
}

function SelectCell<R>({ view, shared, marked }: CellProps<R>) {
  if (view.kind !== 'row' && view.kind !== 'group') return null;
  const name =
    view.kind === 'row'
      ? shared.nameOf(view.row)
      : `${groupName(shared.columns, view.column, view.value)}, ${view.count.toLocaleString('en')} rows`;
  return (
    <Checkbox
      aria-label={`Select ${name}`}
      checked={marked === 'all'}
      indeterminate={marked === 'some'}
      onChange={() => undefined}
      onClick={(event) => shared.calls.pick(view.index, event.shiftKey)}
    />
  );
}

function PartCell<R>(props: CellProps<R>): ReactNode {
  const { view, shared, column, detailOpen, menuOpen } = props;
  if (column.part === 'select') return <SelectCell {...props} />;
  if (view.kind !== 'row') return null;
  const name = shared.nameOf(view.row);
  if (column.part === 'detail')
    return (
      <Button
        variant="quiet"
        size="sm"
        className={s.detailButton}
        aria-expanded={detailOpen}
        aria-label={`Details of ${name}`}
        tabIndex={-1}
        onClick={() => shared.calls.toggleDetail(view.index)}
      >
        <Icon name="chevron-down" />
      </Button>
    );
  return (
    <span className={s.rowMenu}>
      <CellMenu
        label={`More actions for ${name}`}
        icon="dots"
        open={menuOpen}
        onOpenChange={(open) => shared.calls.openMenu(open ? view.key : undefined)}
        items={() => shared.rowMenu?.(view.row)}
      />
    </span>
  );
}

/** The totals of a group on one line, for a list row that has no columns to line them up in. */
export function totalsLine<R>(
  columns: Iterable<Column<R>>,
  values: Readonly<Record<string, number | string | null>>,
): string {
  return [...columns]
    .flatMap((column) => {
      const text = column.aggregate ? totalText(column, values[column.id]) : '';
      return text === '' ? [] : [`${column.name} ${text}`];
    })
    .join(' · ');
}

function GroupCell<R>({
  view,
  shared,
  column,
}: CellProps<R> & { view: ViewRow<R> & { kind: 'group' } }) {
  if (column.part === 'list')
    return (
      <span className={s.listGroup}>
        <GroupLabel view={view} shared={shared} />
        <span className={s.count}>{totalsLine(shared.columns.values(), view.aggregates)}</span>
      </span>
    );
  if (column.id === shared.lead) return <GroupLabel view={view} shared={shared} />;
  return column.aggregate ? totalText(column, view.aggregates[column.id]) : null;
}

function cellContent<R>(props: CellProps<R>): ReactNode {
  const { view, shared, column } = props;
  if (column.part && column.part !== 'list') return <PartCell {...props} />;
  switch (view.kind) {
    case 'group':
      return <GroupCell {...props} view={view} />;
    case 'row':
      if (column.part === 'list' && shared.list)
        return <ListRow row={view.row} list={shared.list} />;
      return <DataCell {...props} view={view} />;
    default:
      return <Skeleton length={SKELETONS[(view.item + column.header.length) % SKELETONS.length]} />;
  }
}

function levelOf<R>(view: ViewRow<R>, column: Column<R>, shared: RowShared<R>): number | undefined {
  return column.id === shared.lead && view.level > 1 ? Math.min(view.level, 8) : undefined;
}

function Cell<R>(props: CellProps<R> & { slot: Slot<R> & { gap: false } }) {
  const { slot, view, shared, column, editing } = props;
  const open = editing?.column === column.id;
  const locked = shared.editable && view.kind === 'row' && !canEdit(column, view.row);
  return (
    <td
      data-col={column.id}
      data-part={column.part}
      data-pin={slot.zone === 'centre' ? undefined : slot.zone}
      data-pin-edge={flag(slot.edge)}
      data-align={column.align === 'end' ? 'end' : undefined}
      data-tone={column.tone}
      data-editing={flag(open)}
      data-level={levelOf(view, column, shared)}
      aria-colindex={slot.index + 1}
      aria-readonly={locked && !column.part ? true : undefined}
    >
      <div className={column.part && column.part !== 'list' ? s.part : s.cell}>
        {cellContent(props)}
      </div>
    </td>
  );
}

/** A row of one cell: what a failed request left out, with a way to ask again. */
function FailedCell<R>({ view, span }: { view: ViewRow<R> & { kind: 'failed' }; span: number }) {
  return (
    <td colSpan={span} data-col="$span" aria-colindex={1} data-failed="">
      {view.says && (
        <div className={s.across}>
          <Icon name="status-bad" />
          <span>
            Rows {view.from.toLocaleString('en')} to {view.to.toLocaleString('en')} did not load.{' '}
            <span className={s.count}>{view.error.message}</span>
          </span>
          <Button size="sm" tabIndex={-1} onClick={view.retry}>
            Retry
          </Button>
        </div>
      )}
    </td>
  );
}

/** The panel under a row. It is as wide as the view, not the table, and its height is measured as it changes. */
function DetailCell<R>({
  view,
  shared,
  width,
  span,
}: RowProps<R> & { view: ViewRow<R> & { kind: 'detail' }; span: number }) {
  const box = useRef<HTMLDivElement>(null);
  const { owner } = view;
  const { measure } = shared.calls;
  useLayoutEffect(() => {
    if (box.current) box.current.style.width = `${width}px`;
  }, [width]);
  useLayoutEffect(() => {
    const element = box.current;
    if (!element) return;
    const read = () => measure(owner, element.offsetHeight);
    read();
    const observer = new ResizeObserver(read);
    observer.observe(element);
    return () => observer.disconnect();
  }, [owner, measure]);
  return (
    <td colSpan={span} data-col="$span" data-free="" aria-colindex={1}>
      <div
        ref={box}
        className={s.detail}
        role="group"
        aria-label={`Details of ${shared.nameOf(view.row)}`}
      >
        {shared.detail?.(view.row)}
      </div>
    </td>
  );
}

/** What assistive technology reads of a row's place: its index, and in groups or a tree its level and its place among its siblings. */
function rowAria<R>({ view, shared, marked }: RowProps<R>, treegrid: boolean) {
  const picks = shared.selectable && (view.kind === 'row' || view.kind === 'group');
  const place = {
    'aria-rowindex': view.index + shared.bands + 2,
    'aria-selected': picks ? marked === 'all' : undefined,
  };
  if (!treegrid || view.kind === 'detail') return place;
  return {
    ...place,
    'aria-level': view.level,
    'aria-setsize': view.siblings,
    'aria-posinset': view.item + 1,
    'aria-expanded': 'open' in view ? view.open : undefined,
  };
}

function RowOf<R>(props: RowProps<R> & { treegrid: boolean }) {
  const { view, shared, active, marked, held, stuck, treegrid } = props;
  const row = useRef<HTMLTableRowElement>(null);
  useLayoutEffect(() => {
    if (row.current) rove(row.current, active);
  });
  const span = shared.slots.length;
  const cells = () => {
    if (view.kind === 'failed') return <FailedCell view={view} span={span} />;
    if (view.kind === 'detail') return <DetailCell {...props} view={view} span={span} />;
    return shared.slots.map((slot) =>
      slot.gap ? (
        <td key={slot.id} aria-hidden="true" />
      ) : (
        <Cell key={slot.column.id} {...props} slot={slot} column={slot.column} />
      ),
    );
  };
  return (
    <tr
      ref={row}
      data-key={view.key}
      data-kind={view.kind}
      data-selected={flag(view.kind === 'row' && marked === 'all')}
      data-held={flag(held)}
      data-menu={flag(props.menuOpen)}
      data-stuck={stuck < 0 ? undefined : stuck}
      {...rowAria(props, treegrid)}
    >
      {cells()}
    </tr>
  );
}

/** One row. It is drawn again only when something it shows changes. */
export const Row = /* @__PURE__ */ memo(RowOf) as typeof RowOf;

/** The totals under the rows. They stay in view while the rows scroll. */
export function FootRow<R>({
  shared,
  totals,
  index,
}: {
  shared: RowShared<R>;
  totals: Readonly<Record<string, number | string | null>>;
  index: number;
}) {
  const content = (column: Column<R>): ReactNode => {
    if (column.part === 'list')
      return (
        <span className={s.listGroup}>
          <span>Total</span>
          <span className={s.count}>{totalsLine(shared.columns.values(), totals)}</span>
        </span>
      );
    if (column.id === shared.lead && !column.aggregate) return 'Total';
    return column.aggregate ? totalText(column, totals[column.id]) : null;
  };
  return (
    <tfoot>
      <tr aria-rowindex={index}>
        {shared.slots.map((slot) =>
          slot.gap ? (
            <td key={slot.id} aria-hidden="true" />
          ) : (
            <td
              key={slot.column.id}
              data-col={slot.column.id}
              data-pin={slot.zone === 'centre' ? undefined : slot.zone}
              data-pin-edge={flag(slot.edge)}
              data-align={slot.column.align === 'end' ? 'end' : undefined}
              aria-colindex={slot.index + 1}
            >
              <div className={s.cell}>{content(slot.column)}</div>
            </td>
          ),
        )}
      </tr>
    </tfoot>
  );
}

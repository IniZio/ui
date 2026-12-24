import type { PointerEvent as ReactPointerEvent, ReactNode } from 'react';
import { Checkbox } from '../Checkbox';
import { Icon } from '../Icon';
import { VisuallyHidden } from '../VisuallyHidden';
import { MenuItem, MenuSeparator } from '../Menu';
import { BandHead } from './BandHead';
import { CellMenu } from './CellMenu';
import type { Column } from './column.ts';
import { headRows, type Band, type Bands } from './engine/bands.ts';
import type { ColumnLayout, SortDirection, SortRule } from './engine/types.ts';
import type { Slot } from './slots.ts';
import type { Mark } from './use-selection.ts';
import s from './DataTable.module.css';

export type HeadCalls = {
  sort: (column: string, add: boolean) => void;
  setSort: (column: string, direction: SortDirection | undefined, add: boolean) => void;
  group: (column: string, on: boolean) => void;
  filter: (column: string) => void;
  pin: (column: string, pin: 'start' | 'end' | undefined) => void;
  /** Moves a column one place towards the start or the end. */
  nudge: (column: string, by: -1 | 1) => void;
  fit: (column: string) => void;
  hide: (column: string) => void;
  openMenu: (column: string | undefined) => void;
  toggleAll: () => void;
  /** A press on a head that did not become a drag. */
  press: (column: string, add: boolean) => void;
  /** A press on the edge of a head, and on the head itself. */
  resizeFrom: (event: ReactPointerEvent<HTMLElement>, column: string) => void;
  dragFrom: (event: ReactPointerEvent<HTMLElement>, column: string) => void;
  dragBand: (event: ReactPointerEvent<HTMLElement>, band: Band) => void;
};

export type HeadProps<R> = {
  slots: readonly Slot<R>[];
  bands: Bands;
  sort: readonly SortRule[];
  groupBy: readonly string[];
  layout: ColumnLayout;
  active: string | undefined;
  /** The band that holds focus. */
  activeBand: Band | undefined;
  menu: string | undefined;
  marked: Mark;
  /** The accessible name of select all, with how many rows it covers. */
  allLabel: string;
  multiple: boolean;
  canFilter: boolean;
  /** Every column, for the sort menu of a list below 640px. */
  columns: ReadonlyMap<string, Column<R>>;
  calls: HeadCalls;
};

const ARIA_SORT = { ascending: 'ascending', descending: 'descending' } as const;

function SortMark({ sort, column }: { sort: readonly SortRule[]; column: string }) {
  const at = sort.findIndex((rule) => rule.column === column);
  const rule = sort[at];
  if (!rule) return null;
  return (
    <span className={s.sorted}>
      <Icon name={rule.direction === 'ascending' ? 'arrow-up' : 'arrow-down'} />
      {sort.length > 1 && <span className={s.sortPlace}>{at + 1}</span>}
      {sort.length > 1 && <VisuallyHidden>in the sort order</VisuallyHidden>}
    </span>
  );
}

function sortItems<R>({ sort, calls }: HeadProps<R>, column: Column<R>): ReactNode {
  if (column.sortable === false) return null;
  const now = sort.find((rule) => rule.column === column.id);
  const others = sort.some((rule) => rule.column !== column.id);
  const set = (direction: SortDirection | undefined, add: boolean) => () =>
    calls.setSort(column.id, direction, add);
  return (
    <>
      <MenuItem icon="arrow-up" onClick={set('ascending', false)}>
        Sort ascending
      </MenuItem>
      <MenuItem icon="arrow-down" onClick={set('descending', false)}>
        Sort descending
      </MenuItem>
      {others && !now && (
        <MenuItem icon="arrow-up-down" onClick={set('ascending', true)}>
          Add to sort
        </MenuItem>
      )}
      {now && (
        <MenuItem icon="close" onClick={set(undefined, true)}>
          Clear sort
        </MenuItem>
      )}
      <MenuSeparator />
    </>
  );
}

function dataItems<R>({ groupBy, calls, canFilter }: HeadProps<R>, column: Column<R>): ReactNode {
  const grouped = groupBy.includes(column.id);
  const filters = canFilter && column.filterable !== false;
  const groups = column.groupable !== false;
  if (!filters && !groups) return null;
  return (
    <>
      {filters && (
        <MenuItem icon="funnel" onClick={() => calls.filter(column.id)}>
          Filter
        </MenuItem>
      )}
      {groups && (
        <MenuItem icon="layers" onClick={() => calls.group(column.id, !grouped)}>
          {grouped ? 'Stop grouping' : 'Group by this column'}
        </MenuItem>
      )}
      <MenuSeparator />
    </>
  );
}

function placeItems<R>({ layout, calls }: HeadProps<R>, column: Column<R>): ReactNode {
  const { id } = column;
  const start = layout.start.includes(id);
  const end = layout.end.includes(id);
  const [back, on] = document.dir === 'rtl' ? ['right', 'left'] : ['left', 'right'];
  return (
    <>
      {!start && (
        <MenuItem icon="panel-left" onClick={() => calls.pin(id, 'start')}>
          Pin to start
        </MenuItem>
      )}
      {!end && (
        <MenuItem icon="panel-right" onClick={() => calls.pin(id, 'end')}>
          Pin to end
        </MenuItem>
      )}
      {(start || end) && (
        <MenuItem icon="unlink" onClick={() => calls.pin(id, undefined)}>
          Unpin
        </MenuItem>
      )}
      <MenuItem
        icon="chevron-left"
        shortcut={['Alt', '⇧', '←']}
        onClick={() => calls.nudge(id, -1)}
      >
        Move {back}
      </MenuItem>
      <MenuItem
        icon="chevron-right"
        shortcut={['Alt', '⇧', '→']}
        onClick={() => calls.nudge(id, 1)}
      >
        Move {on}
      </MenuItem>
      <MenuItem icon="chevron-up-down" onClick={() => calls.fit(id)}>
        Fit to content
      </MenuItem>
      {column.hideable !== false && (
        <MenuItem icon="eye-off" onClick={() => calls.hide(id)}>
          Hide column
        </MenuItem>
      )}
    </>
  );
}

/** A column head, and how many head rows it goes down over. */
type PartProps<R> = HeadProps<R> & { slot: Slot<R> & { gap: false }; rows: number | undefined };

function ColumnHead<R>(props: PartProps<R>) {
  const { slot, rows, sort, menu, calls, active } = props;
  const { column } = slot;
  const { id, header, name } = column;
  const rule = sort.find((one) => one.column === id);
  const sortable = column.sortable !== false;
  return (
    <th
      scope="col"
      rowSpan={rows}
      data-col={id}
      data-head=""
      data-pin={slot.zone === 'centre' ? undefined : slot.zone}
      data-pin-edge={slot.edge ? '' : undefined}
      data-align={column.align === 'end' ? 'end' : undefined}
      data-sortable={sortable ? '' : undefined}
      aria-colindex={slot.index + 1}
      aria-sort={rule ? ARIA_SORT[rule.direction] : undefined}
      tabIndex={active === id ? 0 : -1}
      onPointerDown={(event) => calls.dragFrom(event, id)}
      onClick={(event) => {
        const control = (event.target as Element).closest('button, [role="menu"]');
        if (!control && event.currentTarget.contains(event.target as Node))
          calls.press(id, event.shiftKey);
      }}
      onContextMenu={(event) => {
        event.preventDefault();
        calls.openMenu(id);
      }}
    >
      <div className={s.head}>
        <span className={s.headText}>{header}</span>
        <SortMark sort={sort} column={id} />
        <CellMenu
          label={`${name} column menu`}
          icon="chevron-down"
          open={menu === id}
          onOpenChange={(open) => calls.openMenu(open ? id : undefined)}
          items={() => (
            <>
              {sortItems(props, column)}
              {dataItems(props, column)}
              {placeItems(props, column)}
            </>
          )}
        />
      </div>
      <span
        className={s.handle}
        aria-hidden="true"
        onPointerDown={(event) => calls.resizeFrom(event, id)}
        onClick={(event) => event.stopPropagation()}
        onDoubleClick={() => calls.fit(id)}
      />
    </th>
  );
}

function PartHead<R>({ slot, rows, marked, allLabel, multiple, calls, active }: PartProps<R>) {
  const { column } = slot;
  const all = column.part === 'select' && multiple;
  const target = active === column.id;
  return (
    <th
      scope="col"
      rowSpan={rows}
      data-col={column.id}
      data-part={column.part}
      data-pin={slot.zone === 'centre' ? undefined : slot.zone}
      data-pin-edge={slot.edge ? '' : undefined}
      aria-colindex={slot.index + 1}
      tabIndex={target && !all ? 0 : -1}
    >
      <div className={s.part}>
        {all ? (
          <Checkbox
            aria-label={allLabel}
            checked={marked === 'all'}
            indeterminate={marked === 'some'}
            tabIndex={target ? 0 : -1}
            onChange={calls.toggleAll}
          />
        ) : (
          <VisuallyHidden>{column.header}</VisuallyHidden>
        )}
      </div>
    </th>
  );
}

/** The head of a list below 640px: one menu in place of the heads, since there is one column. */
function ListHead<R>({ slot, sort, menu, calls, columns, active }: PartProps<R>) {
  const { id } = slot.column;
  const now = columns.get(sort[0]?.column ?? '')?.name;
  const sortable = [...columns.values()].filter((column) => column.sortable !== false);
  return (
    <th scope="col" data-col={id} aria-colindex={slot.index + 1} tabIndex={active === id ? 0 : -1}>
      <div className={s.head}>
        <CellMenu
          label="Sort"
          icon="arrow-up-down"
          open={menu === id}
          onOpenChange={(open) => calls.openMenu(open ? id : undefined)}
          items={() =>
            sortable.map((column) => {
              const rule = sort.find((one) => one.column === column.id);
              const icon = rule?.direction === 'descending' ? 'arrow-down' : 'arrow-up';
              return (
                <MenuItem
                  key={column.id}
                  icon={rule && icon}
                  onClick={() => calls.sort(column.id, false)}
                >
                  {column.name}
                </MenuItem>
              );
            })
          }
        />
        <span className={s.headText}>{now ? `Sorted by ${now}` : 'Not sorted'}</span>
      </div>
    </th>
  );
}

const headFor = <R,>(column: Column<R>) => {
  if (column.part === 'list') return ListHead;
  return column.part ? PartHead : ColumnHead;
};

/** The column heads, under their bands. They stay at the top of the table while its rows scroll. */
export function Head<R>(props: HeadProps<R>) {
  const { slots, bands, activeBand, calls } = props;
  return (
    <thead>
      {headRows(bands, slots).map((cells, level) => (
        <tr key={level} aria-rowindex={level + 1} data-bands={level < bands.depth ? '' : undefined}>
          {cells.map((cell) => {
            if (cell.band)
              return (
                <BandHead
                  key={cell.band.id}
                  {...cell}
                  active={activeBand === cell.band}
                  calls={calls}
                />
              );
            const { slot } = cell;
            const rows = cell.rows > 1 ? cell.rows : undefined;
            if (slot.gap) return <td key={slot.id} rowSpan={rows} aria-hidden="true" />;
            const Part = headFor(slot.column);
            return <Part key={slot.column.id} {...props} slot={slot} rows={rows} />;
          })}
        </tr>
      ))}
    </thead>
  );
}

import {
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ClipboardEvent,
  type ComponentProps,
  type MouseEvent,
  type ReactNode,
  type Ref,
} from 'react';
import { cx } from '../../cx';
import { ErrorState } from '../ErrorState';
import { VisuallyHidden } from '../VisuallyHidden';
import { Cols } from './BandHead';
import { Body } from './Body';
import type { Column, DataColumn } from './column.ts';
import { copyText } from './copy.ts';
import type { EditorCalls } from './Editor';
import type { Model } from './engine/model.ts';
import type { DataSource, RowSelection } from './engine/types.ts';
import type { FilterDraft } from './Filters';
import { Foot, Nothing } from './Foot';
import { Head } from './Head';
import { rowOfLine } from './keys.ts';
import { FootRow, type RowCalls, type RowShared } from './Rows';
import { applyWidths, slotsKey, slotsOf, type Slot } from './slots.ts';
import { Tools, type Tool } from './Tools';
import { useArrangement, type Arranged } from './use-arrangement.ts';
import { useColumnGestures } from './use-column-gestures.ts';
import { useExport, type ExportRows } from './use-export.ts';
import { useEditing, type EditingApi, type OnEdit } from './use-editing.ts';
import { useFocus, type FocusApi } from './use-focus.ts';
import { useHeadCalls } from './use-head-calls.ts';
import { gridKeys } from './use-keyboard.ts';
import {
  configOf,
  hasChildrenOf,
  isLocal,
  useColumns,
  useHeldRow,
  useModel,
  useMoved,
  usePageInRange,
  useResultCount,
  useSource,
  type DataTableTree,
} from './use-rows.ts';
import { useSelection, type SelectionApi } from './use-selection.ts';
import { useStable } from './use-stable.ts';
import { useTableState, type StateProps, type TableState } from './use-table-state.ts';
import { useSize, useViewport, type Viewport } from './use-viewport.ts';
import s from './DataTable.module.css';

export type { DataTableTree };

/** What a product can ask of a table through its ref. */
export type DataTableHandle = {
  /** Asks the source for the rows again. The old ones stay until the new ones come. */
  refresh: () => void;
  /** Scrolls a loaded row into view, by id, and says whether it was found. */
  showRow: (id: string) => boolean;
  /**
   * Reads the rows for a file: every row that matches the filter and the search, in the order of the
   * sort, loaded or not. Give the answer to toCsv or toXlsx. Nothing on the page changes. It rejects
   * when the source fails, when the signal aborts and when the table leaves the page. An edit still open
   * in its editor is not in it.
   */
  exportRows: ExportRows;
};

type OwnProps<R> = StateProps & {
  /** Names the table for assistive technology. */
  label: string;
  /** The rows: an array, or a source that loads them. A new array or a new source is new data, so keep it the same between renders. */
  data: readonly R[] | DataSource<R>;
  /** The columns, in order. Keep the array outside the component, or in useMemo. */
  columns: readonly DataColumn<R>[];
  /** A row's own id. Selection, focus, edits and open details follow it. */
  rowId: (row: R) => string;
  /** Adds a checkbox to each row. multiple also adds select all, which covers rows not loaded yet. */
  selection?: 'single' | 'multiple';
  /** The bulk actions, such as small quiet Buttons, given what is selected. */
  selectionActions?: (selection: RowSelection, count: number) => ReactNode;
  /** The MenuItem elements of a row's menu. */
  rowMenu?: (row: R) => ReactNode;
  /** The panel that opens under a row. Its height can be anything, and can change. */
  detail?: (row: R) => ReactNode;
  /** Draws the rows as a tree under the first column. A tree does not group. */
  tree?: DataTableTree<R>;
  /** The tools over the table. None when left out. */
  tools?: readonly Tool[];
  /** Your own controls, at the end of the tools. */
  actions?: ReactNode;
  /** Shows pages of this many rows in place of one long table. */
  pageSize?: number;
  /** Saves an edited cell. Reject to keep the editor open with the message. Return the row when the server changed more of it. Without it nothing is editable. */
  onEdit?: OnEdit<R>;
  /** What shows when there are no rows at all. */
  empty?: ReactNode;
  /** The most the table may be high, in px. 'fill' takes the height of what holds it. When left out the table grows with its rows, up to the height of the window. */
  height?: number | 'fill';
  ref?: Ref<DataTableHandle>;
};

/** Every other prop goes to the element around the table. */
export type DataTableProps<R> = OwnProps<R> &
  Omit<ComponentProps<'div'>, keyof OwnProps<R> | 'children' | 'aria-label'>;

const OWN: Record<keyof OwnProps<object>, true> = {
  state: true,
  defaultState: true,
  onStateChange: true,
  label: true,
  data: true,
  columns: true,
  rowId: true,
  selection: true,
  selectionActions: true,
  rowMenu: true,
  detail: true,
  tree: true,
  tools: true,
  actions: true,
  pageSize: true,
  onEdit: true,
  empty: true,
  height: true,
  ref: true,
};

/** The props the table does not use itself. */
const hostProps = <R,>(props: DataTableProps<R>): ComponentProps<'div'> =>
  Object.fromEntries(Object.entries(props).filter(([name]) => !Object.hasOwn(OWN, name)));

const NO_TOOLS: readonly Tool[] = [];
const EDIT_FIELD = '[data-editing] :is(input, select, textarea, button)';
const CONTROL = 'a, button, input, select, textarea, label, thead';

const coarsePointer = () =>
  typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;

/** A line for a screen reader. The same words twice are said twice, since the second ends in a space that does not break. */
function useSay(): [string, (text: string) => void] {
  const [text, setText] = useState('');
  const { say } = useStable({
    say: (next: string) =>
      setText((now) => (now === next ? `${next}${String.fromCharCode(160)}` : next)),
  });
  return [text, say];
}

/** Everything one table is made of, built once per render and handed to its parts. */
type Core<R> = Arranged<R> & {
  columns: ReadonlyMap<string, Column<R>>;
  table: TableState;
  model: Model<R>;
  viewport: Viewport;
  focus: FocusApi;
  picks: SelectionApi<R>;
  editing: EditingApi;
  held: string | undefined;
  exportRows: ExportRows;
  menu: string | undefined;
  openMenu: (key: string | undefined) => void;
  toggleOpen: (index: number) => void;
  /** Moves focus to a cell by the key of its row and its column, and says whether the table shows it. */
  goTo: (key: string, column: string) => boolean;
  say: (text: string) => void;
  message: string;
  width: number;
  hasFoot: boolean;
};

const toggled = (list: readonly string[], one: string) =>
  list.includes(one) ? list.filter((each) => each !== one) : [...list, one];

type Refs = {
  scroller: React.RefObject<HTMLDivElement | null>;
  probe: React.RefObject<HTMLDivElement | null>;
  grid: React.RefObject<HTMLTableElement | null>;
};

function useCore<R>(props: DataTableProps<R>, { scroller, probe, grid }: Refs): Core<R> {
  const { data, rowId, detail, tree, selection } = props;
  const columns = useColumns(props.columns);
  const table = useTableState(props);
  const { state, change } = table;
  const [message, say] = useSay();
  const [menu, setMenu] = useState<string | undefined>(undefined);
  const local = isLocal(data);
  const size = useSize(scroller, probe);
  const parts = {
    select: selection !== undefined,
    detail: detail !== undefined,
    menu: props.rowMenu !== undefined,
  };
  const arranged = useArrangement(
    columns,
    state.columns,
    parts,
    tree ? 0 : state.groupBy.length,
    size.width,
    coarsePointer(),
  );

  // While an edited row is held the model keeps the source it had, so nothing moves under the person.
  const newest = useSource(data, columns, rowId, tree?.children);
  const [held, setHeld] = useState<{ source: DataSource<R>; key: string } | undefined>(undefined);
  const source = held?.source ?? newest;
  const model = useModel(
    configOf({
      source,
      columns,
      state,
      size,
      rowId,
      tree,
      hasDetail: parts.detail,
      pageSize: props.pageSize,
    }),
  );
  useHeldRow(held?.key, model, newest, data, rowId);
  useMoved(model, held?.key, say);
  useResultCount(model, say);
  usePageInRange(model, table, props.pageSize);
  const editing = useEditing({
    columns,
    model,
    state,
    onEdit: props.onEdit,
    local,
    kept: (key) => (isLocal(data) ? data.find((row) => rowId(row) === key) : undefined),
    say,
    refocus: () => grid.current?.querySelector<HTMLElement>(EDIT_FIELD)?.focus(),
    held: held?.key,
    onHeld: (key) =>
      setHeld((now) => (key === undefined ? undefined : { source: now?.source ?? source, key })),
  });

  const hasFoot =
    !model.failure() &&
    !model.waiting() &&
    [...columns.values()].some((column) => column.aggregate);
  const { shown, bands } = arranged;
  const viewport = useViewport({
    scroller,
    size,
    model,
    arrangement: shown,
    bands: bands.depth,
    hasFoot,
    instant: local,
  });
  const focus = useFocus({
    table: grid,
    model,
    arrangement: shown,
    bands,
    viewport: () => viewport,
    onLeaveRow: (key) => {
      if (key !== held?.key) editing.release();
    },
  });
  const picks = useSelection({ mode: selection, table, model, say });
  const exportRows = useExport({
    label: props.label,
    source: newest,
    local,
    model,
    table,
    columns,
    layout: arranged.layout,
    shown: arranged.list
      ? undefined
      : shown.columns.flatMap(({ column }) => (column.part ? [] : [column.id])),
    rowId,
    hasChildren: hasChildrenOf(tree),
  });
  return {
    exportRows,
    ...arranged,
    columns,
    table,
    model,
    viewport,
    focus,
    picks,
    editing,
    held: held?.key,
    menu,
    openMenu(key) {
      setMenu(key);
      if (key === undefined) focus.back();
    },
    toggleOpen(index) {
      const view = model.view(index);
      if (!view) return;
      viewport.hold(index);
      change({ expanded: toggled(state.expanded, view.key) });
    },
    goTo(key, id) {
      const row = model.find(key);
      const column = shown.columns.findIndex((one) => one.column.id === id);
      if (row === undefined || column < 0) return false;
      focus.go({ row, column });
      return true;
    },
    say,
    message,
    width: size.width,
    hasFoot,
  };
}

/** What the cells of the body can do. */
function useRowCalls<R>(core: Core<R>): RowCalls & EditorCalls {
  const { model, viewport, table, editing, focus, picks, shown } = core;
  const { spot } = focus;
  const beside = (by: number) => () =>
    focus.go({
      ...spot,
      column: Math.min(Math.max(spot.column + by, 0), shown.columns.length - 1),
    });
  const leave = {
    stay: focus.back,
    blur: () => undefined,
    down: () => focus.go({ ...spot, row: Math.min(spot.row + 1, model.layout().rows - 1) }),
    next: beside(1),
    back: beside(-1),
  };
  return useStable({
    toggleOpen: core.toggleOpen,
    toggleDetail(index) {
      const view = model.view(index);
      if (!view) return;
      viewport.hold(index);
      table.change({ details: toggled(table.state.details, view.key) });
    },
    pick: picks.pick,
    openMenu: core.openMenu,
    measure: model.setDetailHeight,
    type: editing.type,
    put: editing.put,
    commit: (then, value) => editing.commit(leave[then], value),
    cancel() {
      editing.cancel();
      focus.back();
    },
  } satisfies RowCalls & EditorCalls);
}

/** What every row shares. It keeps its identity until something in it changes, so a scroll draws only new rows. */
function useShared<R>(
  props: DataTableProps<R>,
  core: Core<R>,
  slots: readonly Slot<R>[],
): RowShared<R> {
  const { columns, list, shown, bands } = core;
  const id = useId();
  const calls = useRowCalls(core);
  const latest = useRef(props);
  latest.current = props;
  const lead = shown.columns.find(({ column }) => !column.part || column.part === 'list')?.column
    .id;
  const [menu, detail, editable, tree, selectable] = [
    props.rowMenu !== undefined,
    props.detail !== undefined,
    props.onEdit !== undefined,
    props.tree !== undefined,
    props.selection !== undefined,
  ];
  return useMemo(() => {
    const named = columns.get(lead ?? '') ?? list?.title ?? [...columns.values()][0];
    return {
      slots,
      bands: bands.depth,
      list,
      columns,
      rowMenu: menu ? (row) => latest.current.rowMenu?.(row) : undefined,
      detail: detail ? (row) => latest.current.detail?.(row) : undefined,
      nameOf: (row) => named?.text(row) || latest.current.rowId(row),
      selectable,
      editable,
      tree,
      lead,
      calls,
      id,
    };
  }, [
    slots,
    bands.depth,
    list,
    columns,
    lead,
    calls,
    id,
    menu,
    detail,
    editable,
    tree,
    selectable,
  ]);
}

function allLabel(total: number | undefined, { selection }: TableState['state']): string {
  if (selection.mode === 'include') return `Select all ${(total ?? 0).toLocaleString('en')} rows`;
  const left =
    selection.ids.length > 0 ? `, ${selection.ids.length.toLocaleString('en')} left out` : '';
  return `All ${selection.count.toLocaleString('en')} rows selected${left}`;
}

/** The pointer on a row: Shift and Cmd or Ctrl select it, and a double click edits. */
function pointerProps<R>({ picks, editing, focus, bands }: Core<R>, selects: boolean) {
  return {
    onClick(event: MouseEvent<HTMLTableElement>) {
      const target = event.target as Element;
      const row = target.closest('tr');
      if (!(event.shiftKey || event.metaKey || event.ctrlKey)) return;
      if (target.closest(CONTROL) || row?.dataset.key === undefined) return;
      if (target.closest('table') !== event.currentTarget) return;
      picks.pick(rowOfLine(row, bands), event.shiftKey);
    },
    onMouseDown(event: MouseEvent<HTMLTableElement>) {
      // Shift+click picks a range of rows, so it must not select the text between them.
      if (event.shiftKey && selects) event.preventDefault();
    },
    onDoubleClick(event: MouseEvent<HTMLTableElement>) {
      const cell = (event.target as Element).closest('[data-col]');
      if (cell && cell === document.activeElement) editing.start(focus.spot.row, focus.column);
    },
  };
}

function copyFrom<R>(event: ClipboardEvent<HTMLTableElement>, core: Core<R>) {
  const { model, shown, table, focus, say } = core;
  const picked = window.getSelection()?.toString();
  if (picked || (event.target as Element).matches('input:not([type="checkbox"]), textarea')) return;
  const columns = shown.columns.map((one) => one.column);
  const copied = copyText(model, columns, table.state.selection, focus.spot);
  if (!copied) return;
  event.preventDefault();
  event.clipboardData.setData('text/plain', copied.text);
  say(copied.said);
}

/** What stands in the place of the rows: the reason they did not load, or that there are none. */
function Instead<R>({ core, empty }: { core: Core<R>; empty: ReactNode }) {
  const { model, table } = core;
  const failure = model.failure();
  if (failure)
    return (
      <div className={s.instead}>
        <ErrorState
          title="The rows did not load"
          text="Check your connection, then try again."
          detail={failure.error.message}
          onRetry={failure.retry}
        />
      </div>
    );
  if (model.waiting() || model.layout().rows > 0) return null;
  return (
    <div className={s.instead}>
      <Nothing table={table} empty={empty} />
    </div>
  );
}

/** How many rows assistive technology is told of: the head and the totals too, and -1 while the end is not known. */
function rowCount<R>({ model, bands, hasFoot }: Core<R>, grouped: boolean): number {
  if (!grouped && !model.waiting() && model.total() === undefined) return -1;
  return model.layout().rows + bands.depth + 1 + Number(hasFoot);
}

/**
 * A table for data that is long, wide or worked on: it sorts, filters, groups, totals, pins, selects
 * and edits, over an array or a server, and draws only the rows and columns in view. For a short list
 * that only shows, use Table.
 */
export function DataTable<R>(props: DataTableProps<R>) {
  const { label, height, selection, tools = NO_TOOLS } = props;
  const root = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const probe = useRef<HTMLDivElement>(null);
  const grid = useRef<HTMLTableElement>(null);
  const line = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState<FilterDraft | undefined>(undefined);
  const core = useCore(props, { scroller, probe, grid });
  const { columns, table, model, viewport, focus, picks, editing } = core;
  const { layout, shown, bands, list, width } = core;
  const { state } = table;

  const editedAt = shown.columns.findIndex((one) => one.column.id === editing.editing?.column);
  const made = slotsOf(shown, viewport.columns, [focus.spot.column, editedAt], bands);
  // The slots stay the same object while they draw the same cells, so a resize draws no row again.
  const slots = useMemo(() => made, [slotsKey(made), columns]);
  const shared = useShared(props, core, slots);
  useLayoutEffect(() => {
    if (grid.current) applyWidths(grid.current, slots, shown, width, bands);
    if (scroller.current)
      scroller.current.style.maxHeight = typeof height === 'number' ? `${height}px` : '';
  });
  useImperativeHandle(props.ref, () => ({
    refresh: model.refresh,
    showRow(id) {
      const index = model.find(id);
      if (index !== undefined) viewport.reveal(index, focus.spot.column);
      return index !== undefined;
    },
    exportRows: core.exportRows,
  }));

  const gestures = useColumnGestures({
    root,
    scroller,
    line,
    columns,
    layout,
    arrangement: shown,
    bands,
    model,
    preview: (next) =>
      grid.current && applyWidths(grid.current, slots, core.place(next), width, bands),
    save: (next) => table.change({ columns: next }),
    say: core.say,
  });
  const headCalls = useHeadCalls({
    table,
    columns,
    layout,
    gestures,
    toggleAll: picks.toggleAll,
    openMenu: core.openMenu,
    filter: (column) => setDraft({ at: undefined, column }),
  });
  const onKeyDown = gridKeys({
    spot: focus.spot,
    column: focus.column,
    band: focus.band,
    bounds: () => ({
      rows: model.layout().rows,
      columns: shown.columns.length,
      page: viewport.page,
      bands,
      rtl: scroller.current !== null && getComputedStyle(scroller.current).direction === 'rtl',
    }),
    view: model.view,
    parentOf: (row) => model.holders(row).at(-1),
    lead: shared.lead,
    selection,
    selected: picks.count,
    hasRowMenu: props.rowMenu !== undefined,
    go: focus.go,
    edit: (typed) => editing.start(focus.spot.row, focus.column, typed),
    undo: () => editing.undo(core.goTo, focus.back),
    toggleOpen: core.toggleOpen,
    pick: picks.pick,
    selectAll: picks.all,
    clear: picks.clear,
    openMenu: core.openMenu,
    sort: headCalls.sort,
    resize: gestures.resizeBy,
    nudge: gestures.nudge,
    nudgeBand: gestures.nudgeBand,
  });
  const treegrid = props.tree !== undefined || state.groupBy.length > 0;
  const loading = model.busy() || model.waiting();
  const multiple = selection === 'multiple';
  return (
    <div
      {...hostProps(props)}
      ref={root}
      className={cx(s.root, props.className)}
      data-fill={height === 'fill' ? '' : undefined}
    >
      <Tools
        tools={list ? tools.filter((tool) => tool !== 'columns') : tools}
        actions={props.actions}
        columns={columns}
        table={table}
        layout={layout}
        draft={draft}
        onDraft={setDraft}
        exportRows={core.exportRows}
        total={model.total()}
        selected={picks.count}
        say={core.say}
      />
      <div
        ref={scroller}
        className={s.scroller}
        data-busy={model.busy() ? '' : undefined}
        data-list={list ? '' : undefined}
      >
        <div ref={probe} className={s.probe} aria-hidden="true">
          <div />
        </div>
        <table
          {...pointerProps(core, selection !== undefined)}
          ref={grid}
          className={s.table}
          role={treegrid ? 'treegrid' : 'grid'}
          aria-label={label}
          aria-rowcount={rowCount(core, treegrid)}
          aria-colcount={shown.columns.length}
          aria-multiselectable={multiple ? true : undefined}
          aria-busy={loading ? true : undefined}
          onKeyDown={onKeyDown}
          onFocus={focus.onFocus}
          onBlur={focus.onBlur}
          onCopy={(event) => copyFrom(event, core)}
        >
          <Cols slots={slots} bands={bands} />
          <Head
            slots={slots}
            bands={bands}
            sort={state.sort}
            groupBy={state.groupBy}
            layout={layout}
            active={focus.spot.row === -1 ? focus.column : undefined}
            activeBand={focus.band}
            menu={core.menu}
            marked={picks.head}
            allLabel={allLabel(model.total(), state)}
            multiple={multiple}
            canFilter={tools.includes('filter')}
            columns={columns}
            calls={headCalls}
          />
          <Body
            model={model}
            viewport={viewport}
            shared={shared}
            treegrid={treegrid}
            row={focus.spot.row}
            column={focus.column}
            markOf={picks.markOf}
            editing={editing.editing}
            held={core.held}
            details={state.details}
            menu={core.menu}
            width={width}
          />
          {core.hasFoot && model.layout().rows > 0 && (
            <FootRow
              shared={shared}
              totals={model.totals()}
              index={model.layout().rows + bands.depth + 2}
            />
          )}
        </table>
        <Instead core={core} empty={props.empty} />
      </div>
      <div ref={line} className={s.dropLine} hidden />
      {(selection || props.pageSize || tools.length > 0) && (
        <Foot
          table={table}
          model={model}
          picks={picks}
          pageSize={props.pageSize}
          actions={props.selectionActions}
        />
      )}
      <VisuallyHidden role="status">{core.message}</VisuallyHidden>
    </div>
  );
}

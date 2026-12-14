import {
  Children,
  createContext,
  use,
  useRef,
  useState,
  type ComponentProps,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type Ref,
} from 'react';
import { cx } from '../../cx';
import { Checkbox } from '../Checkbox';
import { Icon } from '../Icon';
import s from './Table.module.css';

/** One column of a table, in order. Its col element carries what the column does at each width. */
export type TableColumn = {
  /** tablet: the column gives way from 640 to 1023px wide, its head and every cell, so a fill column keeps a usable width. Leave it out for a column that always shows. */
  hide?: 'tablet';
};

/** Which rows of a selection table are selected, and the row a Shift range starts from. */
type SelectionState = {
  selected: ReadonlySet<string>;
  /** The last row picked without Shift. A Shift pick selects from here to the row picked. */
  anchor: string | undefined;
};

/**
 * What a person did. pick is a click or an arrow key on a row: alone it selects that row only,
 * with toggle (Cmd or Ctrl, a row checkbox, Space) it adds or drops the row, and with extend
 * (Shift) it selects the range from the anchor, added to the rest when toggle is held too.
 */
type Gesture =
  | { type: 'pick'; row: string; toggle?: boolean; extend?: boolean }
  | { type: 'all' }
  | { type: 'none' };

function range(rows: readonly string[], from: string | undefined, to: string) {
  const end = rows.indexOf(to);
  const start = from === undefined ? -1 : rows.indexOf(from);
  if (start < 0) return [to];
  return rows.slice(Math.min(start, end), Math.max(start, end) + 1);
}

/** The state after a gesture, over the rows in the order they show. */
function select(rows: readonly string[], state: SelectionState, gesture: Gesture): SelectionState {
  switch (gesture.type) {
    case 'all':
      return { ...state, selected: new Set(rows) };
    case 'none':
      return { ...state, selected: new Set() };
    case 'pick':
      return gesture.extend ? extendTo(rows, state, gesture) : pick(state, gesture);
  }
}

function extendTo(
  rows: readonly string[],
  state: SelectionState,
  { row, toggle }: { row: string; toggle?: boolean },
): SelectionState {
  const span = range(rows, state.anchor, row);
  const selected = toggle ? new Set([...state.selected, ...span]) : new Set(span);
  return { selected, anchor: state.anchor ?? row };
}

function pick(state: SelectionState, { row, toggle }: { row: string; toggle?: boolean }) {
  if (!toggle) return { selected: new Set([row]), anchor: row };
  const selected = new Set(state.selected);
  if (selected.has(row)) selected.delete(row);
  else selected.add(row);
  return { selected, anchor: row };
}

/** The rows a person can select, kept by the product. Each selectable TableRow names its value. */
export type TableSelection = {
  /** Every selectable row's value, in the order the rows show. Shift ranges and select all read it. */
  rows: readonly string[];
  /** The values selected now. */
  selected: ReadonlySet<string>;
  /** Called with the values to select after a click, a key or a checkbox. */
  onSelectedChange: (selected: ReadonlySet<string>) => void;
};

export type TableProps = ComponentProps<'table'> & {
  /** default gives each cell 12px sides. compact gives 4px sides, 12 after a figure set at the end, for a dense list of runs or issues whose first column is a select column. */
  density?: 'default' | 'compact';
  /** One entry per column, rendered as a colgroup. A column that gives way at tablet width says so here, once. */
  columns?: readonly TableColumn[];
  /** list: below 640px wide each row becomes a list row laid out by its cells' parts, and the column heads go. Leave it out for a table that stays a table. */
  phone?: 'list';
  /** In a list row, the select cell takes the lead's place on every row. A selected row turns this on by itself. */
  selecting?: boolean;
  /**
   * Makes the rows selectable. A click selects one row, Cmd or Ctrl adds or drops one, Shift selects a range.
   * The rows are one tab stop: the arrow keys, Home and End move along them and the selection follows, Shift
   * extends it, Cmd or Ctrl moves focus alone, Space toggles the focused row and Cmd or Ctrl A selects every row.
   * Put a TableSelectAll in the head and a TableSelectCell in each row for the checkboxes.
   */
  selection?: TableSelection;
};

type SelectionModel = {
  selected: ReadonlySet<string>;
  rows: readonly string[];
  /** The row that is the tab stop. */
  stop: string | undefined;
  apply: (gesture: Gesture) => void;
  /** Makes the row the tab stop and focuses it. */
  focus: (row: string) => void;
  place: (row: string, element: HTMLTableRowElement | null) => void;
};

const SelectionContext = createContext<SelectionModel | null>(null);
const RowContext = createContext<string | undefined>(undefined);

function useSelectionModel(selection: TableSelection | undefined): SelectionModel | null {
  const anchor = useRef<string | undefined>(undefined);
  const elements = useRef(new Map<string, HTMLTableRowElement>());
  const [focused, setFocused] = useState<string | undefined>(undefined);
  if (!selection) return null;
  const { rows, selected, onSelectedChange } = selection;
  return {
    selected,
    rows,
    stop:
      focused !== undefined && rows.includes(focused)
        ? focused
        : (rows.find((row) => selected.has(row)) ?? rows[0]),
    apply(gesture) {
      const next = select(rows, { selected, anchor: anchor.current }, gesture);
      anchor.current = next.anchor;
      onSelectedChange(next.selected);
    },
    focus(row) {
      setFocused(row);
      elements.current.get(row)?.focus();
    },
    place(row, element) {
      if (element) elements.current.set(row, element);
      else elements.current.delete(row);
    },
  };
}

export type TableRowProps = ComponentProps<'tr'> & {
  /** Marks the row as the selected one, drawn as a single solid fill. */
  selected?: boolean;
  /** Dims the row and removes its hover and pressed fills. */
  disabled?: boolean;
  /** The row can be pressed, such as a link or a row that opens a pane. Only then does it fill on hover and press. */
  interactive?: boolean;
  /** The row's value in a table with selection. The table then sets selected, interactive and the row's tab stop. A disabled row, or one whose value is not in the selection's rows, is not selectable. */
  value?: string;
};

export type TableCellProps = Omit<ComponentProps<'td'>, 'align'> & {
  /** Horizontal alignment. Numeric columns use end, and an end cell sets its figures tabular. */
  align?: 'start' | 'end';
  /**
   * An id is muted, in the text face with tabular figures. Muted marks times and subtitles. Numeric sets figures tabular in a column that stays at the start.
   * select is the 42px column of row checkboxes, inset to the pane's padding. mark is a 28px column that centres one glyph, such as a Status or Priority mark.
   * actions is the 48px column at the end that holds a row's menu button. The button keeps its space and shows on row hover and focus, and always under a coarse pointer.
   */
  kind?: 'text' | 'id' | 'muted' | 'numeric' | 'select' | 'mark' | 'actions';
  /**
   * The cell's place in a list row, in a table whose phone is list. lead is the glyph at the start of the first line. title is the
   * first line, two lines at most, with a TableTitle's labels on a third line. meta cells share the second line in order, apart by a dot. The line never runs past the row:
   * a truncate meta cell is the one that gives way when the line is short, and with none every meta cell gives way. trailing sits at the end of the first line. A cell of kind actions is the row menu.
   * The lead and row menu columns exist only when a row of the table has that part. A cell with no part does not show in a list row. A product link or button in a cell keeps its tap area.
   */
  part?: 'lead' | 'title' | 'meta' | 'trailing';
  /** Renders a column head (th) instead of a data cell (td). */
  header?: boolean;
  /** The width of the column, set on its head cell. hug fits the content, xs, sm, md and lg are 64, 96, 144 and 224px, and fill takes what is left. Leave it out for a column that shares the rest. */
  width?: 'hug' | 'xs' | 'sm' | 'md' | 'lg' | 'fill';
  /** Cuts a line that does not fit with an ellipsis. Pair it with a fill column, or with a width. A meta cell of a list table is cut only in the list row. */
  truncate?: boolean;
  /** On a column head: the column can be sorted, and this is its order now. The head becomes a button with an arrow. */
  sort?: 'ascending' | 'descending' | 'none';
  /** Called when the sort button on the head is pressed. */
  onSort?: () => void;
};

/** A data table with a hairline under the column heads and rows on a 36px pitch, a hairline between them only in a phone list. Mark it selectable in plain HTML, so the script keeps its checkboxes and rows in step. */
export function Table({
  density = 'default',
  columns,
  phone,
  selecting = false,
  selection,
  className,
  children,
  ...rest
}: TableProps) {
  const model = useSelectionModel(selection);
  const table = (
    <table
      {...rest}
      className={cx(s.root, className)}
      data-density={density === 'compact' ? density : undefined}
      data-phone={phone}
      data-selecting={selecting ? '' : undefined}
    >
      {columns && (
        <colgroup>
          {columns.map((column, i) => (
            <col key={i} data-hide={column.hide} />
          ))}
        </colgroup>
      )}
      {children}
    </table>
  );
  return model ? <SelectionContext value={model}>{table}</SelectionContext> : table;
}

/** What makes a TableTitle a link. They go to the title's a, and onClick goes there too, so a router can take the press. */
export type TableTitleLink = Pick<
  ComponentProps<'a'>,
  'href' | 'target' | 'rel' | 'download' | 'hrefLang' | 'referrerPolicy'
>;

export type TableTitleProps = Omit<ComponentProps<'span'>, 'children' | 'onClick'> &
  TableTitleLink & {
    /** The title. It ends in an ellipsis where it does not fit. */
    children: ReactNode;
    /** Tags after the title. In a list row they take the third line, on one line. An empty list leaves the line out. */
    labels?: ReactNode;
    /** With an href, a press on the link; without one, a press on the title. */
    onClick?: (event: MouseEvent<HTMLElement>) => void;
  };

/**
 * The content of a title cell: the title, then its labels. With an href the title is a link that keeps
 * the title's look and ellipsis, underlined on hover; the labels stay outside it. The row is not a link,
 * so a click elsewhere on it is the row's. data-state names the link's state, so it goes to the link.
 */
export function TableTitle({
  children,
  labels,
  className,
  href,
  target,
  rel,
  download,
  hrefLang,
  referrerPolicy,
  onClick,
  ...rest
}: TableTitleProps) {
  const link = href !== undefined;
  const { 'data-state': state, ...span } = rest as typeof rest & { 'data-state'?: string };
  return (
    <span
      {...(link ? span : rest)}
      className={cx(s.title, className)}
      onClick={link ? undefined : onClick}
    >
      {link ? (
        <a
          data-state={state}
          className={s.titleText}
          href={href}
          target={target}
          rel={rel}
          download={download}
          hrefLang={hrefLang}
          referrerPolicy={referrerPolicy}
          onClick={onClick}
        >
          {children}
        </a>
      ) : (
        <span className={s.titleText}>{children}</span>
      )}
      {Children.count(labels) > 0 && <span className={s.labels}>{labels}</span>}
    </span>
  );
}

/** Hands element to the caller's ref, and returns what lets it go again. */
function attach<T>(ref: Ref<T> | undefined, element: T): () => void {
  if (typeof ref === 'function') {
    const cleanup = ref(element);
    return typeof cleanup === 'function' ? cleanup : () => ref(null);
  }
  if (ref) {
    ref.current = element;
    return () => {
      ref.current = null;
    };
  }
  return () => {};
}

/** A press inside one of these is the control's own, so it leaves the selection alone. */
const CONTROL =
  'a, button, input, select, textarea, label, [role="button"], [contenteditable="true"]';

/** The index a navigation key moves focus to from at, or undefined for any other key. */
function step(key: string, at: number, last: number): number | undefined {
  switch (key) {
    case 'ArrowDown':
      return Math.min(at + 1, last);
    case 'ArrowUp':
      return Math.max(at - 1, 0);
    case 'Home':
      return 0;
    case 'End':
      return last;
    default:
      return undefined;
  }
}

function SelectableRow({
  model,
  value,
  ...rest
}: Omit<TableRowProps, 'selected' | 'interactive'> & { model: SelectionModel; value: string }) {
  const { rows, apply, focus } = model;
  const onClick = (event: MouseEvent<HTMLTableRowElement>) => {
    rest.onClick?.(event);
    const control = (event.target as Element).closest(CONTROL);
    if (event.defaultPrevented || (control && event.currentTarget.contains(control))) return;
    apply({
      type: 'pick',
      row: value,
      toggle: event.metaKey || event.ctrlKey,
      extend: event.shiftKey,
    });
    focus(value);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLTableRowElement>) => {
    rest.onKeyDown?.(event);
    if (event.defaultPrevented || event.target !== event.currentTarget) return;
    const toggle = event.metaKey || event.ctrlKey;
    const index = step(event.key, rows.indexOf(value), rows.length - 1);
    if (index !== undefined) {
      event.preventDefault();
      const to = rows[index];
      if (to === undefined || to === value) return;
      focus(to);
      if (!toggle || event.shiftKey)
        apply({ type: 'pick', row: to, toggle, extend: event.shiftKey });
    } else if (event.key === ' ') {
      event.preventDefault();
      apply({ type: 'pick', row: value, toggle: true });
    } else if (toggle && event.key.toLowerCase() === 'a') {
      event.preventDefault();
      apply({ type: 'all' });
    }
  };
  return (
    <RowContext value={value}>
      <TableRow
        {...rest}
        ref={(element: HTMLTableRowElement | null) => {
          model.place(value, element);
          const release = attach(rest.ref, element);
          return () => {
            model.place(value, null);
            release();
          };
        }}
        tabIndex={model.stop === value ? 0 : -1}
        selected={model.selected.has(value)}
        interactive
        onClick={onClick}
        onKeyDown={onKeyDown}
        onMouseDown={(event) => {
          rest.onMouseDown?.(event);
          if (event.shiftKey) event.preventDefault();
        }}
      />
    </RowContext>
  );
}

/** A table row. The selected row takes a soft accent tint; its cells keep their colours. */
export function TableRow({
  selected = false,
  disabled = false,
  interactive = false,
  value,
  ...rest
}: TableRowProps) {
  const model = use(SelectionContext);
  if (model && value !== undefined) {
    if (!disabled && model.rows.includes(value))
      return <SelectableRow {...rest} model={model} value={value} />;
    return (
      <RowContext value={value}>
        <TableRow {...rest} selected={selected} disabled={disabled} interactive={interactive} />
      </RowContext>
    );
  }
  return (
    <tr
      {...rest}
      aria-selected={selected ? true : undefined}
      aria-disabled={disabled ? true : undefined}
      data-selected={selected ? '' : undefined}
      data-disabled={disabled ? '' : undefined}
      data-interactive={interactive ? '' : undefined}
    />
  );
}

/** A cell of a row. Pass header for a column head, which gets scope col unless you set one. */
export function TableCell({
  align,
  kind,
  header = false,
  width,
  truncate = false,
  sort,
  onSort,
  part,
  children,
  ...rest
}: TableCellProps) {
  const data = {
    'data-align': align,
    'data-kind': kind,
    'data-part': part,
    'data-width': width,
    'data-truncate': truncate ? '' : undefined,
  };
  if (!header)
    return (
      <td {...rest} {...data}>
        {children}
      </td>
    );
  if (sort === undefined)
    return (
      <th scope="col" {...rest} {...data}>
        {children}
      </th>
    );
  const arrow =
    sort === 'ascending' ? 'arrow-up' : sort === 'descending' ? 'arrow-down' : 'chevron-up-down';
  return (
    <th scope="col" {...rest} {...data} aria-sort={sort}>
      <button type="button" className={s.sort} onClick={onSort}>
        {children}
        <Icon name={arrow} />
      </button>
    </th>
  );
}

export type TableSelectAllProps = Omit<
  TableCellProps,
  'children' | 'kind' | 'header' | 'sort' | 'onSort'
> & {
  /** The checkbox's name, such as "Select all files". */
  label: string;
};

/** The head cell of the select column in a table with selection: a checkbox that selects every row, or clears them when all are selected. It shows a dash while only some are. */
export function TableSelectAll({ label, ...rest }: TableSelectAllProps) {
  const model = use(SelectionContext);
  if (!model) throw new Error('TableSelectAll needs a Table with selection.');
  const count = model.rows.filter((row) => model.selected.has(row)).length;
  const every = count > 0 && count === model.rows.length;
  return (
    <TableCell {...rest} header kind="select">
      <Checkbox
        aria-label={label}
        checked={every}
        indeterminate={count > 0 && !every}
        onChange={() => model.apply({ type: every ? 'none' : 'all' })}
      />
    </TableCell>
  );
}

export type TableSelectCellProps = Omit<
  TableCellProps,
  'children' | 'kind' | 'header' | 'sort' | 'onSort'
> & {
  /** The checkbox's name, such as "Select report.pdf". */
  label: string;
};

/** The select cell of a row with a value, in a table with selection: a checkbox that adds or drops its row. The row is the tab stop, so the checkbox is not one. */
export function TableSelectCell({ label, ...rest }: TableSelectCellProps) {
  const model = use(SelectionContext);
  const row = use(RowContext);
  if (!model || row === undefined)
    throw new Error('TableSelectCell needs a TableRow with a value, in a Table with selection.');
  return (
    <TableCell {...rest} kind="select">
      <Checkbox
        aria-label={label}
        tabIndex={-1}
        disabled={!model.rows.includes(row)}
        checked={model.selected.has(row)}
        onChange={() => {
          model.apply({ type: 'pick', row, toggle: true });
          model.focus(row);
        }}
      />
    </TableCell>
  );
}

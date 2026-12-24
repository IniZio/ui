import {
  Children,
  createContext,
  use,
  useId,
  useRef,
  useState,
  type ComponentProps,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { attachRef } from '../../attach-ref';
import type { FrameTarget } from '../../behaviour/frame-gesture';
import type { DragTarget, RowDrag, RowDrop } from '../../behaviour/row-drag';
import { typeOnto, type Typed } from '../../behaviour/type-ahead';
import { cx } from '../../cx';
import { nextSelection, type SelectionGesture } from '../../selection';
import { useFrame } from '../../use-frame';
import { useRowDrag } from '../../use-row-drag';
import { Checkbox } from '../Checkbox';
import { Icon } from '../Icon';
import s from './Table.module.css';

/** One column of a table, in order. Its col element carries what the column does at each width. A product that hides a column's cells itself must hide the matching col too, or the later columns take the wrong widths. */
export type TableColumn = {
  /** The widths at which the column gives way, its head and every cell, so a fill column keeps a usable width. tablet is 640 to 1023px wide, below-900 is 640 to 899 and below-1200 is 640 to 1199. A hidden column takes no width, in a fixed layout too. Under 640px the phone list or the product decides. Leave it out for a column that always shows. */
  hide?: 'tablet' | 'below-900' | 'below-1200';
  /** A width set on the column's col element as its width attribute. A number is an exact width in px. A percent, such as '30%', is that share of the table. When any column has one the table lays out fixed: each such column takes its width and a column without one shares the rest. Exact widths that add up to more than the pane make the table wider than the pane, and a share does not. A truncate cell then cuts with an ellipsis. Leave it out of every column to keep the auto layout, where a head cell's width is a hint. */
  width?: number | `${number}%`;
};

/** The rows a person can select, kept by the product. Each selectable TableRow names its value. */
export type TableSelection = {
  /** Every selectable row's value, in the order the rows show. Shift ranges and select all read it. */
  rows: readonly string[];
  /** The values selected now. */
  selected: ReadonlySet<string>;
  /** Called with the values to select after a click, a key or a checkbox, and as a selection frame changes what it crosses. */
  onSelectedChange: (selected: ReadonlySet<string>) => void;
  /**
   * Dragging the mouse from blank space or a row draws a frame that selects what it crosses: every row
   * whose height it spans. Shift adds to the selection, Cmd or Ctrl toggles against it, and Escape puts it
   * back. A plain drag from a selected row draws no frame, and neither does one from a row's title or lead when
   * drag is set: either drags the selection instead. A click on blank space clears the selection. Mouse only.
   */
  frame?: boolean;
  /** Lets the mouse drag the selection. A press and move on a selected row, or on the title or lead of an unselected one, which then becomes the selection, carries what the drag returns. A control in the row, the select cell and the row menu never start one. Not on a phone list or a coarse pointer. */
  drag?: RowDrag;
  /** Lets a row take what is dragged over it, from this table or from outside it. A row being dragged never takes it. */
  drop?: RowDrop;
};

export type TableProps = ComponentProps<'table'> & {
  /** default gives each cell 12px sides. compact gives 4px sides, 12 after a figure set at the end, and leaves a GroupHeader row's cell as it is, for a dense list of runs or issues whose first column is a select column. */
  density?: 'default' | 'compact';
  /** rounded is the default: rows with rounded ends and no line between them. lined puts a hairline under every row, the last included, with square ends and no clip, so a hover fill runs edge to edge. A phone list gets the same line under each row. */
  rows?: 'rounded' | 'lined';
  /** The column heads stay under the title bar while the rows scroll, on the pane surface, with their hairline, below menus. */
  stickyHead?: boolean;
  /** One entry per column, rendered as a colgroup. A column that gives way at tablet width says so here, once. */
  columns?: readonly TableColumn[];
  /** list: below 640px wide each row becomes a list row laid out by its cells' parts, and the column heads go. Leave it out for a table that stays a table. */
  phone?: 'list';
  /** hover is the default: the row menu, a cell of kind actions, shows when its row is hovered or has focus. always shows it at rest too, for a table where the menu is the way into a row. A coarse pointer shows it at rest either way. */
  rowActions?: 'hover' | 'always';
  /** In a list row, the select cell takes the lead's place on every row. A selected row turns this on by itself. */
  selecting?: boolean;
  /**
   * Makes the rows selectable. A click selects one row, Cmd or Ctrl adds or drops one, Shift selects a range.
   * The rows are one tab stop: the arrow keys, Home and End move along them and the selection follows, Shift
   * extends it, Cmd or Ctrl moves focus alone, Space toggles the focused row and Cmd or Ctrl A selects every row.
   * Typing a name jumps to the next row whose title starts with it and selects that row alone, as an arrow does. Keys typed within 700 ms
   * extend the word and search from the current row, and one letter typed again cycles through the rows that start with it. A row's title is
   * its TableTitle text, or its textValue. Space joins a word once it has started, and Escape, an arrow, Home, End or a press ends it. Nothing
   * moves while Cmd, Ctrl or Alt is held or a control in the row has focus.
   * Put a TableSelectAll in the head and a TableSelectCell in each row for the checkboxes.
   */
  selection?: TableSelection;
  /**
   * Draws the rows as a tree, the WAI-ARIA treegrid: the table gets role treegrid and each TableRow its level and open state. The Name area of a row is, in order, an indent of 20px for each level above 1, a 16px
   * disclosure slot, the lead and the title, all inside the row's TableTitle (its lead prop), so the select column and every other column stay put. The slot is empty on a leaf so names line up. In a phone
   * list the lead column holds the same. With a selection, Right on a closed branch opens it and on an open one moves to its first child, and Left on an open branch closes it and on a child or a closed branch moves to its parent.
   */
  tree?: boolean;
};

type SelectionModel = {
  selected: ReadonlySet<string>;
  rows: readonly string[];
  /** The row that is the tab stop. */
  stop: string | undefined;
  apply: (gesture: SelectionGesture<string>) => void;
  /** Makes the row the tab stop and focuses it. */
  focus: (row: string) => void;
  place: (row: string, element: HTMLTableRowElement | null) => void;
  /** The selectable rows on the page now, in order, with their elements. */
  shown: () => [string, HTMLTableRowElement][];
  /** The word being typed. */
  typed: Typed;
  frameTarget: (surface: HTMLElement) => FrameTarget;
  dragTarget: (surface: HTMLElement) => DragTarget;
};

/** Where a press on an unselected row starts a drag: its title and its lead picture. */
const STARTS = `.${s.titleText}, td[data-part="lead"], .${s.lead}`;
/** A press on a tree row's disclosure is its own: it starts no frame and no drag. */
const DISCLOSURE = `button.${s.slot}`;
const NOT_FRAME = `[data-kind="select"], ${DISCLOSURE}`;

const SelectionContext = createContext<SelectionModel | null>(null);
const TreeContext = createContext(false);
/** What a tree row tells its title: the disclosure's state and what it calls. */
type RowTree = { open: boolean | undefined; onOpenChange: ((open: boolean) => void) | undefined };
const RowTreeContext = createContext<RowTree | null>(null);
const RowContext = createContext<string | undefined>(undefined);

function useSelectionModel(selection: TableSelection | undefined): SelectionModel | null {
  const anchor = useRef<string | undefined>(undefined);
  const elements = useRef(new Map<string, HTMLTableRowElement>());
  const [focused, setFocused] = useState<string | undefined>(undefined);
  const typed = useRef<Typed>({});
  if (!selection) return null;
  const { rows, selected, onSelectedChange } = selection;
  const stop =
    focused !== undefined && rows.includes(focused)
      ? focused
      : (rows.find((row) => selected.has(row)) ?? rows[0]);
  return {
    selected,
    rows,
    stop,
    apply(gesture) {
      const next = nextSelection(rows, { selected, anchor: anchor.current }, gesture);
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
    shown: () =>
      rows.flatMap((row) => {
        const element = elements.current.get(row);
        return element ? [[row, element] as [string, HTMLTableRowElement]] : [];
      }),
    typed: typed.current,
    frameTarget(surface) {
      typed.current.word = undefined;
      const values = new Map<HTMLElement, string>();
      const valueOf = (element: HTMLElement) => values.get(element) ?? '';
      return {
        surface,
        frameClass: s.selectionFrame,
        hit: 'rows',
        notStart: selection.drag ? `${NOT_FRAME}, ${STARTS}` : NOT_FRAME,
        items: () =>
          rows.flatMap((row) => {
            const element = elements.current.get(row);
            if (element) values.set(element, row);
            return element ? [element] : [];
          }),
        isSelected: (element) => selected.has(valueOf(element)),
        begin: () => setFocused(stop),
        select: (next) => onSelectedChange(new Set([...next].map(valueOf))),
        settle(element) {
          anchor.current = valueOf(element);
          setFocused(valueOf(element));
          element.focus({ preventScroll: true });
        },
      };
    },
    dragTarget(surface) {
      const shown = () =>
        rows.flatMap((row) => {
          const element = elements.current.get(row);
          return element ? [[row, element] as const] : [];
        });
      const valueOf = (element: HTMLElement) =>
        shown().find(([, one]) => one === element)?.[0] ?? '';
      return {
        surface,
        drag: selection.drag,
        drop: selection.drop,
        name: `.${s.titleText}`,
        starts: STARTS,
        notStart: `[data-kind="select"], [data-kind="actions"], ${DISCLOSURE}`,
        chipClass: s.dragChip,
        items: () => shown().map(([, element]) => element),
        valueOf,
        isSelected: (element) => selected.has(valueOf(element)),
        select: onSelectedChange,
      };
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
  /** The row holds the detail of the row before it, such as a build log: one cell that spans the columns, as tall as its text, with block padding. It never fills on hover or press and is never interactive. In a table with lined rows, while it is shown, the row before it draws no hairline and this row draws it. hidden takes it out, in a phone list too. A cell in a phone list shows without a part. */
  detail?: boolean;
  /** In a table with tree: the row's depth, 1 for the top level. Deeper rows indent 20px a level, to eight levels. */
  level?: number;
  /** In a table with tree: leave it out for a leaf. true or false makes the row a branch, with a disclosure button, and sets aria-expanded. The product shows or hides the rows under it. */
  open?: boolean;
  /** Called with the state a press on the disclosure, or Right or Left on the row, asks for. The press does nothing else. */
  onOpenChange?: (open: boolean) => void;
  /** What the row is called when a name is typed, for a row whose title is not plain text. Leave it out to use the text of its TableTitle. Plain HTML: data-text-value. */
  textValue?: string;
};

export type TableCellProps = Omit<ComponentProps<'td'>, 'align'> & {
  /** Horizontal alignment. Numeric columns use end, and an end cell sets its figures tabular. */
  align?: 'start' | 'end';
  /**
   * An id is muted, in the text face with tabular figures. Muted marks times and subtitles. Numeric sets figures tabular in a column that stays at the start.
   * select is the 42px column of row checkboxes, inset to the pane's padding. mark is a 28px column that centres one glyph, such as a Status or Priority mark. thumb is a column just wide enough for a micro Thumb, centred on the row.
   * actions is the 48px column at the end that holds a row's menu button. The button keeps its space and shows on row hover and focus, and always under a coarse pointer or with the table's rowActions always.
   */
  kind?: 'text' | 'id' | 'muted' | 'numeric' | 'select' | 'mark' | 'thumb' | 'actions';
  /**
   * The cell's place in a list row, in a table whose phone is list. lead is the glyph at the start of the first line. title is the
   * first line, two lines at most, or one that ends in an ellipsis with truncate, with a TableTitle's labels on a third line. meta cells share the second line in order, apart by a dot. The last meta cell with align end sits at the end of that line with no dot; an end cell before it stays in order with the others. The line never runs past the row:
   * a truncate meta cell is the one that gives way when the line is short, and with none every meta cell gives way. trailing sits at the end of the first line: text there leaves the meta line to run on under it to the row's end, and a control centres on the row with the meta line stopping before it. A cell of kind actions is the row menu: it stays on the first line and keeps a 44px tap box that does not grow the row.
   * The lead and row menu columns exist only when a row of the table has that part. The lead column is as wide as its cell, at least 20px, with 8px before the title. line is a full line under the meta line, from the title's left edge (see lineStart) to the row's end, with text that wraps and is never cut, no dot before it, and the meta text when its kind is muted. Several stack in order, and with no meta cell the first sits right under the title. A cell with no part does not show in a list row. A product link or button in a cell keeps its tap area.
   */
  part?: 'lead' | 'title' | 'meta' | 'trailing' | 'line';
  /** Renders a column head (th) instead of a data cell (td). With scope="row" in a tbody it is the header of its row, drawn as a body cell. */
  header?: boolean;
  /** The width of the column, set on its head cell. hug fits the content, up to 288px when the column also truncates, xs, sm, md, lg and xl are 64, 96, 144, 224 and 288px, and fill takes what is left. Leave it out for a column that shares the rest. */
  width?: 'hug' | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'fill';
  /** Where a line cell starts in a list row. title is the title's left edge, beside the lead. row is the row's left edge, so a long line wraps under a wide lead instead of in the narrow column beside it. Only part line reads it, and from 640px wide it changes nothing. */
  lineStart?: 'title' | 'row';
  /** Cuts a line that does not fit with an ellipsis. Pair it with a fill column, or with a width. With hug it caps the column at 288px, the xl width. A meta cell of a list table is cut only in the list row. A title cell is one line in a list row too, where it would otherwise take two; its labels stay where labelsPlacement puts them. */
  truncate?: boolean;
  /** On a column head: the column can be sorted, and this is its order now. The head becomes a button with an arrow. */
  sort?: 'ascending' | 'descending' | 'none';
  /** Called when the sort button on the head is pressed. */
  onSort?: () => void;
};

const only = (value: string, wanted: string) => (value === wanted ? value : undefined);
const flag = (on: boolean) => (on ? '' : undefined);
const treegrid = (on: boolean) => (on ? 'treegrid' : undefined);

/** A table for a short list of rows, with a hairline under the column heads and rows at the row height token, a hairline between them only in a phone list or with lined rows. Mark it selectable in plain HTML, so the script keeps its checkboxes and rows in step. */
export function Table({
  tree = false,
  density = 'default',
  columns,
  phone,
  rowActions = 'hover',
  selecting = false,
  selection,
  stickyHead = false,
  rows = 'rounded',
  className,
  children,
  ...rest
}: TableProps) {
  const model = useSelectionModel(selection);
  const frame = model !== null && selection?.frame === true;
  const dragging =
    model !== null && (selection?.drag !== undefined || selection?.drop !== undefined);
  const framed = useFrame(
    frame,
    (surface) => (model as SelectionModel).frameTarget(surface),
    rest.ref,
  );
  const ref = useRowDrag(
    dragging,
    (surface) => (model as SelectionModel).dragTarget(surface),
    framed,
  );
  const table = (
    <table
      data-selectable={model ? '' : undefined}
      role={treegrid(tree)}
      {...rest}
      ref={frame || dragging ? ref : rest.ref}
      className={cx(s.root, className)}
      data-frame-select={frame ? '' : undefined}
      data-density={density === 'compact' ? density : undefined}
      data-phone={phone}
      data-row-actions={only(rowActions, 'always')}
      data-selecting={selecting ? '' : undefined}
      data-sticky-head={stickyHead ? '' : undefined}
      data-rows={rows === 'lined' ? rows : undefined}
      data-tree={flag(tree)}
    >
      {columns && (
        <colgroup>
          {columns.map((column, i) => (
            <col key={i} data-hide={column.hide} width={column.width} />
          ))}
        </colgroup>
      )}
      {children}
    </table>
  );
  const inner = model ? <SelectionContext value={model}>{table}</SelectionContext> : table;
  return <TreeContext value={tree}>{inner}</TreeContext>;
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
    /** In a tree table: the glyph before the title, after the disclosure slot, such as a folder or a file mark. Anywhere else it is left out. */
    lead?: ReactNode;
    /** The title text at the strong weight, for a list whose title must lead a muted second column. */
    strong?: boolean;
    /** Where the labels go in a list row below 640px wide. below is the third line. inline keeps them on the title's line: the title ends in an ellipsis, the labels follow it 8px on and never shrink, and the row keeps two lines. Above 640px wide it changes nothing. */
    labelsPlacement?: 'below' | 'inline';
    /** With an href, a press on the link; without one, a press on the title. */
    onClick?: (event: MouseEvent<HTMLElement>) => void;
    /**
     * What a press on the link covers. title is the title text. row is the whole row: a press anywhere on it follows the link, a link or button in another cell stays above it
     * and takes its own press, the focus ring goes round the row, the title does not underline on hover, and the row fills as an interactive row does. It needs an href. A table with selection keeps title, since a press on a link leaves the selection alone.
     */
    covers?: 'title' | 'row';
  };

/**
 * The content of a title cell: the title, then its labels. With an href the title is a link that keeps
 * the title's look and ellipsis, underlined on hover; the labels stay outside it. The row is not a link,
 * so a click elsewhere on it is the row's, unless covers is row. data-state names the link's state, so it goes to the link.
 */
export function TableTitle({
  children,
  labels,
  labelsPlacement,
  lead,
  strong = false,
  covers = 'title',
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
  const tree = use(RowTreeContext);
  const titleId = useId();
  const nameId = tree ? titleId : undefined;
  const { 'data-state': state, ...span } = rest as typeof rest & { 'data-state'?: string };
  return (
    <span
      {...(link ? span : rest)}
      className={cx(s.title, className)}
      data-labels={labelsPlacement}
      data-strong={strong ? '' : undefined}
      data-covers={link && covers === 'row' ? covers : undefined}
      onClick={link ? undefined : onClick}
    >
      {tree && <TreeStart tree={tree} lead={lead} titleId={titleId} />}
      {link ? (
        <a
          data-state={state}
          id={nameId}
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
        <span id={nameId} className={s.titleText}>
          {children}
        </span>
      )}
      {Children.count(labels) > 0 && <span className={s.labels}>{labels}</span>}
    </span>
  );
}

/** The start of a tree row's name: the disclosure slot, empty on a leaf, then the lead. */
function TreeStart({ tree, lead, titleId }: { tree: RowTree; lead: ReactNode; titleId: string }) {
  const { open, onOpenChange } = tree;
  const buttonId = `${titleId}-slot`;
  return (
    <span className={s.treeStart}>
      {open === undefined ? (
        <span className={s.slot} aria-hidden="true" />
      ) : (
        <button
          type="button"
          id={buttonId}
          className={s.slot}
          aria-label={open ? 'Collapse' : 'Expand'}
          aria-labelledby={`${buttonId} ${titleId}`}
          tabIndex={-1}
          data-open={flag(open)}
          onClick={() => onOpenChange?.(!open)}
        >
          <Icon name="chevron-down" />
        </button>
      )}
      {lead !== undefined && lead !== null && <span className={s.lead}>{lead}</span>}
    </span>
  );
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
  const tree = use(TreeContext);
  const onClick = (event: MouseEvent<HTMLTableRowElement>) => {
    rest.onClick?.(event);
    const control = (event.target as Element).closest(CONTROL);
    if (event.defaultPrevented || (control && event.currentTarget.contains(control))) return;
    apply({
      type: 'pick',
      item: value,
      toggle: event.metaKey || event.ctrlKey,
      extend: event.shiftKey,
    });
    focus(value);
  };
  const visit = (to: string) => {
    focus(to);
    apply({ type: 'pick', item: to });
  };
  const across = (event: KeyboardEvent<HTMLTableRowElement>) => {
    const { open, onOpenChange } = rest;
    const shown = model.shown();
    const at = shown.findIndex(([row]) => row === value);
    const levelAt = (i: number) => Number(shown[i]?.[1].getAttribute('aria-level') ?? 1);
    event.preventDefault();
    if (event.key === 'ArrowRight') {
      if (open === false) onOpenChange?.(true);
      else if (open && at >= 0 && levelAt(at + 1) > levelAt(at)) visit(shown[at + 1]![0]);
      return;
    }
    if (open) return onOpenChange?.(false);
    for (let i = at - 1; i >= 0; i--) if (levelAt(i) < levelAt(at)) return visit(shown[i]![0]);
  };
  const navigate = (event: KeyboardEvent<HTMLTableRowElement>) => {
    const toggle = event.metaKey || event.ctrlKey;
    if (
      tree &&
      !toggle &&
      !event.altKey &&
      (event.key === 'ArrowRight' || event.key === 'ArrowLeft')
    )
      return across(event);
    const index = step(event.key, rows.indexOf(value), rows.length - 1);
    if (index !== undefined) {
      event.preventDefault();
      const to = rows[index];
      if (to === undefined || to === value) return;
      focus(to);
      if (!toggle || event.shiftKey)
        apply({ type: 'pick', item: to, toggle, extend: event.shiftKey });
    } else if (event.key === ' ') {
      event.preventDefault();
      apply({ type: 'pick', item: value, toggle: true });
    } else if (toggle && event.key.toLowerCase() === 'a') {
      event.preventDefault();
      apply({ type: 'all' });
    }
  };
  const onKeyDown = (event: KeyboardEvent<HTMLTableRowElement>) => {
    rest.onKeyDown?.(event);
    if (event.defaultPrevented || event.target !== event.currentTarget) return;
    const typing = typeOnto(
      model.typed,
      event.nativeEvent,
      event.currentTarget,
      model.shown,
      `.${s.titleText}`,
      visit,
    );
    if (!typing) navigate(event);
  };
  return (
    <RowContext value={value}>
      <TableRow
        {...rest}
        ref={(element: HTMLTableRowElement | null) => {
          model.place(value, element);
          const release = attachRef(rest.ref, element);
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
        onPointerDown={(event) => {
          rest.onPointerDown?.(event);
          model.typed.word = undefined;
        }}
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
  detail = false,
  value,
  textValue,
  level = 1,
  open,
  onOpenChange,
  ...rest
}: TableRowProps) {
  const model = use(SelectionContext);
  const tree = use(TreeContext);
  const branch = { level, open, onOpenChange };
  if (model && value !== undefined && !detail) {
    if (!disabled && model.rows.includes(value))
      return (
        <SelectableRow {...rest} {...branch} model={model} value={value} textValue={textValue} />
      );
    return (
      <RowContext value={value}>
        <TableRow
          {...rest}
          {...branch}
          selected={selected}
          disabled={disabled}
          interactive={interactive}
          textValue={textValue}
        />
      </RowContext>
    );
  }
  const row = (
    <tr
      {...rest}
      {...(tree ? { role: 'row', 'aria-level': level, 'aria-expanded': open } : undefined)}
      aria-selected={selected ? true : undefined}
      aria-disabled={disabled ? true : undefined}
      data-selected={flag(selected)}
      data-disabled={flag(disabled)}
      data-interactive={flag(interactive && !detail)}
      data-detail={flag(detail)}
      data-text-value={textValue}
    />
  );
  return <RowTreeContext value={tree ? { open, onOpenChange } : null}>{row}</RowTreeContext>;
}

/** A cell of a row. Pass header for a column head, which gets scope col unless you set one, such as row for the header of a row in a tbody. */
export function TableCell({
  align,
  kind,
  header = false,
  width,
  truncate = false,
  sort,
  onSort,
  part,
  lineStart = 'title',
  children,
  ...rest
}: TableCellProps) {
  const data = {
    'data-align': align,
    'data-kind': kind,
    'data-part': part,
    'data-line-start': lineStart === 'row' ? lineStart : undefined,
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
          model.apply({ type: 'pick', item: row, toggle: true });
          model.focus(row);
        }}
      />
    </TableCell>
  );
}

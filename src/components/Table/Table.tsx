import { Children, type ComponentProps, type ReactNode } from 'react';
import { cx } from '../../cx';
import { Icon } from '../Icon';
import s from './Table.module.css';

/** One column of a table, in order. Its col element carries what the column does at each width. */
export type TableColumn = {
  /** tablet: the column gives way from 640 to 1023px wide, its head and every cell, so a fill column keeps a usable width. Leave it out for a column that always shows. */
  hide?: 'tablet';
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
};

export type TableRowProps = ComponentProps<'tr'> & {
  /** Marks the row as the selected one, drawn as a single solid fill. */
  selected?: boolean;
  /** Dims the row and removes its hover and pressed fills. */
  disabled?: boolean;
  /** The row can be pressed, such as a link or a row that opens a pane. Only then does it fill on hover and press. */
  interactive?: boolean;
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
  className,
  children,
  ...rest
}: TableProps) {
  return (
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
}

export type TableTitleProps = Omit<ComponentProps<'span'>, 'children'> & {
  /** The title, such as a link to the row's page. It ends in an ellipsis where it does not fit. */
  children: ReactNode;
  /** Tags after the title. In a list row they take the third line, on one line. An empty list leaves the line out. */
  labels?: ReactNode;
};

/** The content of a title cell: the title, then its labels. */
export function TableTitle({ children, labels, className, ...rest }: TableTitleProps) {
  return (
    <span {...rest} className={cx(s.title, className)}>
      <span className={s.titleText}>{children}</span>
      {Children.count(labels) > 0 && <span className={s.labels}>{labels}</span>}
    </span>
  );
}

/** A table row. The selected row takes a soft accent tint; its cells keep their colours. */
export function TableRow({
  selected = false,
  disabled = false,
  interactive = false,
  ...rest
}: TableRowProps) {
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

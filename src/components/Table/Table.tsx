import type { ComponentProps } from 'react';
import { cx } from '../../cx';
import { Icon } from '../Icon';
import s from './Table.module.css';

export type TableProps = ComponentProps<'table'> & {
  /** default gives each cell 12px sides. compact gives 4px sides, 12 after a figure set at the end, for a dense list of runs or issues whose first column is a select column. */
  density?: 'default' | 'compact';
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
   * An id is set in mono. Muted marks times and subtitles. Numeric sets figures tabular in a column that stays at the start.
   * select is the 42px column of row checkboxes, inset to the pane's padding. mark is a 28px column that centres one glyph, such as a Status or Priority mark.
   * actions is the 48px column at the end that holds a row's menu button. The button keeps its space and shows on row hover and focus, and always under a coarse pointer.
   */
  kind?: 'text' | 'id' | 'muted' | 'numeric' | 'select' | 'mark' | 'actions';
  /** Renders a column head (th) instead of a data cell (td). */
  header?: boolean;
  /** The width of the column, set on its head cell. hug fits the content, xs, sm, md and lg are 64, 96, 144 and 224px, and fill takes what is left. Leave it out for a column that shares the rest. */
  width?: 'hug' | 'xs' | 'sm' | 'md' | 'lg' | 'fill';
  /** Cuts a line that does not fit with an ellipsis. Pair it with a fill column, or with a width. */
  truncate?: boolean;
  /** On a column head: the column can be sorted, and this is its order now. The head becomes a button with an arrow. */
  sort?: 'ascending' | 'descending' | 'none';
  /** Called when the sort button on the head is pressed. */
  onSort?: () => void;
};

/** A data table with a heavy rule under the column heads and a hairline between rows. Mark it selectable in plain HTML, so the script keeps its checkboxes and rows in step. */
export function Table({ density = 'default', className, ...rest }: TableProps) {
  return (
    <table
      {...rest}
      className={cx(s.root, className)}
      data-density={density === 'compact' ? density : undefined}
    />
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
  children,
  ...rest
}: TableCellProps) {
  const data = {
    'data-align': align,
    'data-kind': kind,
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

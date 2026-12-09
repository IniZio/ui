import type { ComponentProps } from 'react';
import { cx } from '../../cx';
import s from './Table.module.css';

export type TableProps = ComponentProps<'table'>;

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
  /** An id is set in mono. Muted marks times and subtitles. Numeric sets figures tabular in a column that stays at the start. */
  kind?: 'text' | 'id' | 'muted' | 'numeric';
  /** Renders a column head (th) instead of a data cell (td). */
  header?: boolean;
  /** The width of the column, set on its head cell. hug fits the content, xs, sm, md and lg are 64, 96, 144 and 224px, and fill takes what is left. Leave it out for a column that shares the rest. */
  width?: 'hug' | 'xs' | 'sm' | 'md' | 'lg' | 'fill';
  /** Cuts a line that does not fit with an ellipsis. Pair it with a fill column, or with a width. */
  truncate?: boolean;
};

/** A data table with a heavy rule under the column heads and a hairline between rows. */
export function Table({ className, ...rest }: TableProps) {
  return <table {...rest} className={cx(s.root, className)} />;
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
  ...rest
}: TableCellProps) {
  const data = {
    'data-align': align,
    'data-kind': kind,
    'data-width': width,
    'data-truncate': truncate ? '' : undefined,
  };
  return header ? <th scope="col" {...rest} {...data} /> : <td {...rest} {...data} />;
}

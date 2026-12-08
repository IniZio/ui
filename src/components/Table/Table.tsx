import type { ComponentProps } from 'react';
import s from './Table.module.css';

export type TableProps = ComponentProps<'table'>;

export type TableRowProps = ComponentProps<'tr'> & {
  /** Marks the row as the selected one, drawn as a single solid fill. */
  selected?: boolean;
  /** Dims the row and removes its hover and pressed fills. */
  disabled?: boolean;
};

export type TableCellProps = Omit<ComponentProps<'td'>, 'align'> & {
  /** Horizontal alignment. Numeric columns use end. */
  align?: 'start' | 'end';
  /** An id is set in mono. Muted marks times and subtitles. */
  kind?: 'text' | 'id' | 'muted';
  /** Renders a column head (th) instead of a data cell (td). */
  header?: boolean;
};

/** A data table with a heavy rule under the column heads and a hairline between rows. */
export function Table(props: TableProps) {
  return <table {...props} className={s.root} />;
}

/** A table row. The selected row takes one solid fill and the on-selected text colour. */
export function TableRow({ selected = false, disabled = false, ...rest }: TableRowProps) {
  return (
    <tr
      {...rest}
      aria-selected={selected ? true : undefined}
      aria-disabled={disabled ? true : undefined}
      data-selected={selected ? '' : undefined}
      data-disabled={disabled ? '' : undefined}
    />
  );
}

/** A cell of a row. Pass header for a column head, which gets scope col unless you set one. */
export function TableCell({ align, kind, header = false, ...rest }: TableCellProps) {
  const data = { 'data-align': align, 'data-kind': kind };
  return header ? <th scope="col" {...rest} {...data} /> : <td {...rest} {...data} />;
}

import type { ReactNode } from 'react';
import { bandPath } from './engine/bands.ts';
import type { Width } from './engine/columns.ts';
import { dayOf } from './engine/query.ts';
import type {
  AggregateRule,
  CellValue,
  ColumnType,
  EngineColumn,
  FilterScalar,
} from './engine/types.ts';

/** What a cell renderer gets. */
export type DataCellContext<R, V> = {
  value: V;
  row: R;
  /** The value as the column writes it, from format. */
  text: string;
};

/** What a custom editor gets. */
export type DataEditorContext<R, V> = {
  /** The value being edited, before it is saved. */
  value: V;
  row: R;
  /** Keeps a new value in the editor. Enter, Tab or a press elsewhere saves it. */
  onChange: (value: V) => void;
  /** Saves at once, with this value when one is given, for an editor where a pick is the end. */
  commit: (value?: V) => void;
  cancel: () => void;
  /** Spread these on the control: its name and its error state. The table focuses the first control. */
  controlProps: {
    'aria-label': string;
    'aria-invalid': true | undefined;
    'aria-describedby': string | undefined;
  };
};

export type DataColumnEdit<R, V> = {
  /** Says what is wrong with a value, or nothing when it is fine. It can ask a server. The editor stays open with the message under it. */
  validate?(
    value: V,
    row: R,
    options: { signal: AbortSignal },
  ): string | undefined | Promise<string | undefined>;
  /** Whether this row's cell can be edited. Leave it out for a column where every cell can. */
  when?(row: R): boolean;
  /** The row with the new value in it. A column of its own key does this by itself. */
  apply?(row: R, value: V): R;
  /** A control in place of the text field, number field, date field or select the column's type gives. */
  editor?(context: DataEditorContext<R, V>): ReactNode;
};

export type DataColumnOptions<R, V> = {
  /** The name on the column head, in menus and for assistive technology. */
  header: string;
  /** The name over the column and its neighbours of the same band. Give a list for bands in bands, outermost first. */
  band?: string | readonly string[];
  /** How values compare, which filters fit, and which editor opens. number sets figures at the end. Leave it out for text, or for a column with options. */
  type?: ColumnType;
  /** A width in px, or a share of the room left, such as '2fr'. One share when left out. */
  width?: Width;
  /** The least width in px. 64 when left out. */
  minWidth?: number;
  maxWidth?: number;
  /** The edge the column stays at while the others scroll sideways. */
  pin?: 'start' | 'end';
  /** Starts hidden. A person can show it from the column list. */
  hidden?: boolean;
  align?: 'start' | 'end';
  /** Muted marks times, ids and other text that is not the point of the row. */
  tone?: 'muted';
  /** The values the column can hold, with their labels, for a column of type enum. */
  options?: readonly { value: FilterScalar; label: string }[];
  /** What stays off. Everything is on when left out. */
  sortable?: boolean;
  filterable?: boolean;
  groupable?: boolean;
  searchable?: boolean;
  hideable?: boolean;
  /** The order of two values, smallest first, for an array of rows. A server orders its own. */
  compare?(a: V, b: V): number;
  /** The total shown on group rows and in the footer. */
  aggregate?: AggregateRule['function'];
  /** Writes a value as text: in the cell, in group rows, when copied, and in totals without a formatAggregate. */
  format?(value: V): string;
  /** Writes a total as text, on group rows and in the footer, where format does not fit it, such as an average of whole numbers. A date's min and max come as the source gives them. */
  formatAggregate?(value: number | string, aggregate: AggregateRule['function']): string;
  /** Draws the cell. Its text is drawn when left out. */
  cell?(context: DataCellContext<R, V>): ReactNode;
  /** Makes the cells editable. true takes the editor of the column's type. */
  edit?: true | DataColumnEdit<R, V>;
  /** The column's place in a list row below 640px wide. When any column names one, each row becomes a list row there. When none does, the table scrolls sideways under its first column. */
  phone?: 'title' | 'meta' | 'end';
};

type KeysOf<R> = { [K in keyof R & string]: R[K] extends CellValue ? K : never }[keyof R & string];

type KeyColumn<R> = {
  [K in KeysOf<R>]: DataColumnOptions<R, R[K]> & { id: K; computed?: undefined };
}[KeysOf<R>];

export type ComputedColumn<R> = DataColumnOptions<R, CellValue> & {
  id: string;
  computed: true;
  value(row: R): CellValue;
};

/** One column: a key of the row, or a column made with computedColumn. The id names it in the state, so keep it the same between releases. */
export type DataColumn<R> = KeyColumn<R> | ComputedColumn<R>;

/** A column whose value is worked out from the row, such as a margin or a name held in another object. Annotate the row and the value's type follows. */
export function computedColumn<R, V extends CellValue>(
  column: DataColumnOptions<R, V> & { id: string; value: (row: R) => V },
): ComputedColumn<R> {
  return { ...(column as DataColumnOptions<R, CellValue> & typeof column), computed: true };
}

/** A column with every choice made, as the table uses it. */
export type Column<R> = DataColumnOptions<R, CellValue> &
  EngineColumn<R> & {
    /** The table's own column, whose width is not a person's to change. */
    fixed?: boolean;
    /** Drawn by the table itself: the checkboxes, the detail button, the row menu, or a list row. */
    part?: 'select' | 'detail' | 'menu' | 'list';
    /** The header, with its bands in front when another column has the same one. It names the column where its bands do not show. */
    name: string;
    align: 'start' | 'end';
    formatted: (value: CellValue) => string;
  };

const DAY: Intl.DateTimeFormatOptions = {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
};

/** Making a formatter is slow and using one is not, so each is made once, when it is first needed. */
let days: Intl.DateTimeFormat | undefined;
let figures: Intl.NumberFormat | undefined;

/** The day in words. Text that is not a date shows as it is, so the mistake can be seen. */
function dayText(value: CellValue): string {
  const day = dayOf(value);
  if (day === undefined) return value instanceof Date ? '' : String(value);
  return (days ??= new Intl.DateTimeFormat('en-GB', DAY)).format(new Date(day));
}

function plainText(value: CellValue, type: ColumnType): string {
  if (value === null || value === undefined || value === '') return '';
  if (type === 'date') return dayText(value);
  if (type === 'boolean') return value ? 'Yes' : 'No';
  if (type !== 'number') return String(value);
  return (figures ??= new Intl.NumberFormat('en')).format(Number(value));
}

type AnyColumn<R> = DataColumnOptions<R, CellValue> & {
  id: string;
  computed?: true;
  value?(row: R): CellValue;
};

/** Fills in what a column leaves out. */
export function toColumn<R>(column: DataColumn<R>): Column<R> {
  const given = column as AnyColumn<R>;
  const type = given.type ?? (given.options ? 'enum' : 'text');
  const labels = new Map(given.options?.map((option) => [option.value, option.label]));
  const read = (row: R) =>
    given.value ? given.value(row) : (row as Record<string, CellValue>)[given.id];
  const formatted = (value: CellValue) => {
    if (value === null || value === undefined) return '';
    if (given.format) return given.format(value);
    return labels.get(value as FilterScalar) ?? plainText(value, type);
  };
  return {
    ...given,
    name: given.header,
    type,
    read,
    formatted,
    text: (row) => formatted(read(row)),
    searchable: given.searchable ?? true,
    align: given.align ?? (type === 'number' ? 'end' : 'start'),
    compare: given.compare?.bind(given),
  };
}

/** The header with its bands in front. */
export const bandedName = <R>({ band, header }: Column<R>) =>
  [...bandPath(band), header].join(' / ');

/** Names two columns with the same header by their bands, so menus and messages can tell them apart. */
export function named<R>(columns: readonly Column<R>[]): Column<R>[] {
  const headers = columns.map((column) => column.header);
  const twice = (header: string) => headers.indexOf(header) !== headers.lastIndexOf(header);
  return columns.map((column) =>
    twice(column.header) ? { ...column, name: bandedName(column) } : column,
  );
}

/** A total as text. Without a formatAggregate a count is a plain number and the rest read as the cells do. */
export function totalText<R>(column: Column<R>, value: number | string | null | undefined): string {
  if (value === null || value === undefined) return '';
  if (column.formatAggregate && column.aggregate)
    return column.formatAggregate(value, column.aggregate);
  if (column.aggregate === 'count') return Number(value).toLocaleString('en');
  if (column.type === 'date' && typeof value === 'number')
    return column.formatted(new Date(value).toISOString());
  return column.formatted(value);
}

/** The row with a new value in one column. */
export function withValue<R>(column: Column<R>, row: R, value: CellValue): R {
  const edit = column.edit === true ? undefined : column.edit;
  return edit?.apply ? edit.apply(row, value) : { ...row, [column.id]: value };
}

export const canEdit = <R>(column: Column<R>, row: R): boolean =>
  column.edit === true || (column.edit !== undefined && (column.edit.when?.(row) ?? true));

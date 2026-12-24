/** What a column reads from a row to sort, filter, group and total by. */
export type CellValue = string | number | boolean | Date | null | undefined;

/** A group a row belongs to, or null for rows with no value in the column. */
export type GroupValue = string | number | boolean | null;

export type SortDirection = 'ascending' | 'descending';

/** One column the rows are ordered by. The first rule wins, the next one breaks its ties. */
export type SortRule = { column: string; direction: SortDirection };

export type FilterOperator =
  | 'contains'
  | 'not-contains'
  | 'starts-with'
  | 'is'
  | 'is-not'
  | 'less'
  | 'at-most'
  | 'more'
  | 'at-least'
  | 'between'
  | 'any-of'
  | 'none-of'
  | 'empty'
  | 'not-empty';

export type FilterScalar = string | number | boolean;

/** One test of one column. empty and not-empty take no value. any-of and none-of take a list. between takes the lowest and the highest value, and keeps both. A date is a day such as 2026-03-01. */
export type FilterRule = {
  column: string;
  operator: FilterOperator;
  value?: FilterScalar | readonly FilterScalar[];
};

/** Tests joined by all or any. A group can hold groups. No rules means every row passes. */
export type FilterGroup = {
  match: 'all' | 'any';
  rules: readonly (FilterRule | FilterGroup)[];
};

/** A total a column asks for. The source works it out over every row that matches, not only the loaded ones. */
export type AggregateRule = {
  column: string;
  function: 'sum' | 'average' | 'min' | 'max' | 'count';
};

/** Aggregates by column id. null is a total of no values. */
export type Aggregates = Readonly<Record<string, number | string | null>>;

/** What the table asks a source for: one range of one list of rows or of groups. */
export type DataQuery = {
  /** The first item wanted and the one after the last, counted in this list. An empty range asks for count and totals only. */
  start: number;
  end: number;
  sort: readonly SortRule[];
  filter: FilterGroup;
  /** The text in the search field, or an empty string. */
  search: string;
  /** The columns the rows are grouped by, outermost first. */
  groupBy: readonly string[];
  /** The groups this list sits in, outermost first. While it is shorter than groupBy the source answers with groups of the next column, and after that with rows. */
  path: readonly GroupValue[];
  /** In a table with tree: the id of the row whose children are wanted. Undefined at the top level. */
  parent: string | undefined;
  /** What to work out for each group, and for the whole result when totals is true. */
  aggregates: readonly AggregateRule[];
  /** True when the answer must carry totals and total. */
  totals: boolean;
};

/** One group in an answer. */
export type DataGroup = {
  value: GroupValue;
  /** How many rows the group holds, at every depth under it. */
  count: number;
  aggregates?: Aggregates;
};

/** The answer to a query. Give rows or groups, whichever the query asks for. */
export type DataResult<R> = {
  rows?: readonly R[];
  groups?: readonly DataGroup[];
  /** How many items the whole list has. -1 when it is not known: the list then ends at the first answer shorter than its range. */
  count: number;
  /** How many rows match in all, when the query asks for totals. Leave it out for a plain list, where it is count. With groups it counts the rows in them, and in a tree the rows at every depth. */
  total?: number;
  /** The aggregates over every row that matches, when the query asks for totals. */
  totals?: Aggregates;
};

export type LoadOptions = { signal: AbortSignal };

/** Where the rows come from. Keep the object the same between renders: a new one means new data. */
export type DataSource<R> = {
  /** Answers one query. Sort, filter, search, group and totals are the source's work, over all its rows. */
  load: (query: DataQuery, options: LoadOptions) => Promise<DataResult<R>> | DataResult<R>;
  /** The ids of the rows in the query's range, in order. A Shift range over rows not loaded and the checkbox of a group use it. Without it the table loads those rows. */
  ids?: (query: DataQuery, options: LoadOptions) => Promise<readonly string[]> | readonly string[];
  /** How many items one request asks for. */
  blockSize?: number;
};

/** One exported cell. A date is a day such as 2026-03-01, and a blank is null. */
export type ExportCell = string | number | boolean | null;

export type ExportColumn = {
  id: string;
  header: string;
  /** The names over the column, outermost first. Empty for a column with no band. */
  band: readonly string[];
  type: ColumnType;
};

/** What exportRows gives, as plain values. toCsv and toXlsx write it to a file. */
export type ExportTable = {
  /** The table's label. An Excel sheet takes it as its name. */
  label: string;
  columns: readonly ExportColumn[];
  /** One list of cells for each row, in the order of the columns. */
  rows: readonly (readonly ExportCell[])[];
  /** The cells of the totals row, when the export asked for one. */
  totals?: readonly ExportCell[];
};

export type ExportProgress = {
  /** How many rows the source has sent. */
  done: number;
  /** How many it will send in all, or undefined while that is not known. */
  total: number | undefined;
};

/** The rows a select all was made over. */
export type SelectionScope = { filter: FilterGroup; search: string };

/**
 * The selected rows. include lists them. exclude means every row the scope matches, loaded or not,
 * but for the ids listed; count is how many rows the scope matched when it was made.
 */
export type RowSelection =
  | { mode: 'include'; ids: readonly string[] }
  | { mode: 'exclude'; ids: readonly string[]; scope: SelectionScope; count: number };

/** How the columns are laid out. A column a list does not name keeps what its definition says. */
export type ColumnLayout = {
  order: readonly string[];
  widths: Readonly<Record<string, number>>;
  hidden: readonly string[];
  start: readonly string[];
  end: readonly string[];
};

/** Everything a person can change in the table. It is plain JSON, with no rows in it. */
export type DataTableState = {
  sort: readonly SortRule[];
  filter: FilterGroup;
  search: string;
  groupBy: readonly string[];
  /** The open groups, by key, and in a tree the open rows, by id. */
  expanded: readonly string[];
  /** The rows whose detail shows, by id. */
  details: readonly string[];
  columns: ColumnLayout;
  selection: RowSelection;
  /** The page shown, from 0, in a table with pages. */
  page: number;
};

export type ColumnType = 'text' | 'number' | 'date' | 'enum' | 'boolean';

/** What the engine needs to know of a column. */
export type EngineColumn<R> = {
  id: string;
  type: ColumnType;
  read: (row: R) => CellValue;
  text: (row: R) => string;
  compare?: (a: CellValue, b: CellValue) => number;
  aggregate?: AggregateRule['function'];
  searchable: boolean;
};

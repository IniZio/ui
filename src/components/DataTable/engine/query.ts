import type {
  AggregateRule,
  Aggregates,
  CellValue,
  ColumnType,
  EngineColumn,
  FilterGroup,
  FilterRule,
  FilterScalar,
  GroupValue,
  SortRule,
} from './types.ts';

const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** A date as a number to order by. A Date, an ISO string and a time in ms all work. A day alone is its first moment where the person is. */
export function timeOf(value: CellValue): number {
  if (value instanceof Date) return value.getTime();
  if (typeof value === 'number') return value;
  const text = String(value);
  return Date.parse(DAY.test(text) ? `${text}T00:00` : text);
}

/**
 * The day of a date, such as 2026-03-01, or undefined for what is not a date. A day alone is that day
 * everywhere, and a moment falls on the day it has where the person is. Filters, groups, cells and
 * editors all read the day here.
 */
export function dayOf(value: CellValue): string | undefined {
  const date = new Date(timeOf(value));
  if (Number.isNaN(date.getTime())) return undefined;
  const pad = (part: number, length: number) => String(part).padStart(length, '0');
  return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1, 2)}-${pad(date.getDate(), 2)}`;
}

/** No value, which in a column of dates is also what is not a date. */
const isBlank = (value: CellValue, type?: ColumnType) =>
  value === null ||
  value === undefined ||
  value === '' ||
  value !== value ||
  (type === 'date' && Number.isNaN(timeOf(value)));

/** A value as something < and > can order, by the type of its column. Dates compare by day. */
function comparable(value: CellValue, type: ColumnType): string | number {
  if (type === 'number' || type === 'boolean') return Number(value);
  if (type === 'date') return dayOf(value) ?? '';
  return String(value).toLowerCase();
}

/** Two values are the same: dates by day, text without case, the rest exactly. */
function same(value: CellValue, wanted: CellValue, type: ColumnType): boolean {
  if (type === 'date' || type === 'text')
    return comparable(value, type) === comparable(wanted, type);
  return value === wanted;
}

const listOf = (rule: FilterRule): readonly FilterScalar[] =>
  [rule.value ?? []].flat() as readonly FilterScalar[];

const one = (rule: FilterRule) => listOf(rule)[0];

/** How many values a rule needs before it tests anything. */
const NEEDS: Partial<Record<FilterRule['operator'], number>> = {
  empty: 0,
  'not-empty': 0,
  between: 2,
};

const has = (value: CellValue, part: CellValue) =>
  String(value).toLowerCase().includes(String(part).toLowerCase());

type Test = (value: CellValue, rule: FilterRule, type: ColumnType) => boolean;

/** The tests a value that is not blank can pass. */
const TESTS: Record<Exclude<FilterRule['operator'], 'empty' | 'not-empty'>, Test> = {
  contains: (value, rule) => has(value, one(rule)),
  'not-contains': (value, rule) => !has(value, one(rule)),
  'starts-with': (value, rule) =>
    String(value)
      .toLowerCase()
      .startsWith(String(one(rule)).toLowerCase()),
  is: (value, rule, type) => same(value, one(rule), type),
  'is-not': (value, rule, type) => !same(value, one(rule), type),
  less: (value, rule, type) => comparable(value, type) < comparable(one(rule), type),
  'at-most': (value, rule, type) => comparable(value, type) <= comparable(one(rule), type),
  more: (value, rule, type) => comparable(value, type) > comparable(one(rule), type),
  'at-least': (value, rule, type) => comparable(value, type) >= comparable(one(rule), type),
  between(value, rule, type) {
    const [low, high] = listOf(rule);
    const at = comparable(value, type);
    return at >= comparable(low, type) && at <= comparable(high, type);
  },
  'any-of': (value, rule, type) => listOf(rule).some((wanted) => same(value, wanted, type)),
  'none-of': (value, rule, type) => !listOf(rule).some((wanted) => same(value, wanted, type)),
};

const NEGATIVE = new Set(['not-contains', 'is-not', 'none-of']);

/** Whether one value passes one rule. A blank value passes empty and the rules that say what it is not. */
export function passes(value: CellValue, rule: FilterRule, type: ColumnType): boolean {
  const blank = isBlank(value, type);
  if (rule.operator === 'empty') return blank;
  if (rule.operator === 'not-empty') return !blank;
  if (blank) return NEGATIVE.has(rule.operator);
  return TESTS[rule.operator](value, rule, type);
}

const isGroup = (rule: FilterRule | FilterGroup): rule is FilterGroup => 'rules' in rule;

/** A rule with a value still missing, such as one a person is still writing. */
export const isUnfinished = (rule: FilterRule) => listOf(rule).length < (NEEDS[rule.operator] ?? 1);

/** Whether a row passes a filter. A rule on a column that does not exist, or with a value still missing, is ignored. */
export function matches<R>(
  row: R,
  filter: FilterGroup,
  columns: ReadonlyMap<string, EngineColumn<R>>,
): boolean {
  if (filter.rules.length === 0) return true;
  const test = (rule: FilterRule | FilterGroup) => {
    if (isGroup(rule)) return matches(row, rule, columns);
    const column = columns.get(rule.column);
    return !column || isUnfinished(rule) || passes(column.read(row), rule, column.type);
  };
  return filter.match === 'all' ? filter.rules.every(test) : filter.rules.some(test);
}

/** Whether any searchable column of a row shows the text. */
export function found<R>(row: R, search: string, columns: Iterable<EngineColumn<R>>): boolean {
  const wanted = search.trim().toLowerCase();
  if (wanted === '') return true;
  for (const column of columns)
    if (column.searchable && column.text(row).toLowerCase().includes(wanted)) return true;
  return false;
}

/** The columns a filter reads, at every depth. */
export function filterColumns(filter: FilterGroup): string[] {
  return filter.rules.flatMap((rule) => (isGroup(rule) ? filterColumns(rule) : [rule.column]));
}

const collator = /* @__PURE__ */ new Intl.Collator('en', { numeric: true, sensitivity: 'base' });

/** Orders two values of one column, smallest first. Blanks are for the caller. */
export function compareValues(a: CellValue, b: CellValue, type: ColumnType): number {
  if (type === 'text' || type === 'enum') return collator.compare(String(a), String(b));
  return type === 'date' ? timeOf(a) - timeOf(b) : Number(a) - Number(b);
}

/** What a column holds, to order by. What is not a date is a blank, and dates are read once here, not at each comparison. */
function sortValues<R>(rows: readonly R[], column: EngineColumn<R>): CellValue[] {
  if (column.type !== 'date' || column.compare) return rows.map(column.read);
  return rows.map((row) => {
    const value = column.read(row);
    return isBlank(value, 'date') ? null : timeOf(value);
  });
}

type Key<R> = { values: CellValue[]; column: EngineColumn<R>; sign: 1 | -1 };

function compareAt<R>({ values, column, sign }: Key<R>, a: number, b: number): number {
  const left = values[a];
  const right = values[b];
  const blanks = Number(isBlank(left)) - Number(isBlank(right));
  if (blanks !== 0 || isBlank(left)) return blanks;
  const order = column.compare
    ? column.compare(left, right)
    : compareValues(left, right, column.type);
  return order * sign;
}

/** The rows in order. Blank values come last in either direction, and ties keep the order given. */
export function sortRows<R>(
  rows: readonly R[],
  sort: readonly SortRule[],
  columns: ReadonlyMap<string, EngineColumn<R>>,
): readonly R[] {
  const keys = sort.flatMap((rule): Key<R>[] => {
    const column = columns.get(rule.column);
    if (!column) return [];
    return [
      { values: sortValues(rows, column), column, sign: rule.direction === 'ascending' ? 1 : -1 },
    ];
  });
  if (keys.length === 0) return rows;
  const order = rows.map((_, index) => index);
  order.sort((a, b) => {
    for (const key of keys) {
      const found = compareAt(key, a, b);
      if (found !== 0) return found;
    }
    return a - b;
  });
  return order.map((index) => rows[index] as R);
}

/** The group a value falls in. A date groups by its day, and a blank by null. */
export function groupValue(value: CellValue, type: ColumnType): GroupValue {
  if (isBlank(value, type)) return null;
  if (type === 'date') return dayOf(value) ?? null;
  if (typeof value === 'number' || typeof value === 'boolean') return value;
  return String(value);
}

function numbers<R>(rows: readonly R[], column: EngineColumn<R>): number[] {
  return rows.flatMap((row) => {
    const value = column.read(row);
    if (isBlank(value, column.type)) return [];
    return [column.type === 'date' ? timeOf(value) : Number(value)];
  });
}

const REDUCE: Record<AggregateRule['function'], (values: number[]) => number | null> = {
  count: (values) => values.length,
  sum: (values) => values.reduce((sum, value) => sum + value, 0),
  average: (values) =>
    values.length === 0 ? null : values.reduce((sum, value) => sum + value, 0) / values.length,
  min: (values) => (values.length === 0 ? null : values.reduce((a, b) => Math.min(a, b))),
  max: (values) => (values.length === 0 ? null : values.reduce((a, b) => Math.max(a, b))),
};

/** The first or the last date as its row holds it, so that a day alone stays a day. */
function edgeDate<R>(
  rows: readonly R[],
  column: EngineColumn<R>,
  edge: 'min' | 'max',
): number | string | null {
  const sign = edge === 'min' ? 1 : -1;
  const dates = rows.map(column.read).filter((value) => !isBlank(value, 'date'));
  if (dates.length === 0) return null;
  const found = dates.reduce((a, b) => (timeOf(b) * sign < timeOf(a) * sign ? b : a));
  return found instanceof Date ? found.toISOString() : (found as number | string);
}

function total<R>(rows: readonly R[], column: EngineColumn<R>, rule: AggregateRule) {
  if (column.type === 'date' && (rule.function === 'min' || rule.function === 'max'))
    return edgeDate(rows, column, rule.function);
  return REDUCE[rule.function](numbers(rows, column));
}

/** The aggregates of a set of rows, by column id. Blanks do not count. */
export function aggregate<R>(
  rows: readonly R[],
  rules: readonly AggregateRule[],
  columns: ReadonlyMap<string, EngineColumn<R>>,
): Aggregates {
  return Object.fromEntries(
    rules.flatMap((rule) => {
      const column = columns.get(rule.column);
      return column ? [[rule.column, total(rows, column, rule)]] : [];
    }),
  );
}

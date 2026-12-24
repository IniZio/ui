import type { Column } from './column.ts';
import type { ColumnType, FilterOperator, FilterRule } from './engine/types.ts';

type Words = readonly (readonly [FilterOperator, string])[];

const BLANK: Words = [
  ['empty', 'is empty'],
  ['not-empty', 'is not empty'],
];

const OWN: Readonly<Record<ColumnType, Words>> = {
  text: [
    ['contains', 'contains'],
    ['not-contains', 'does not contain'],
    ['is', 'is'],
    ['is-not', 'is not'],
    ['starts-with', 'starts with'],
  ],
  number: [
    ['is', '='],
    ['is-not', '≠'],
    ['less', '<'],
    ['at-most', '≤'],
    ['more', '>'],
    ['at-least', '≥'],
    ['between', 'between'],
  ],
  date: [
    ['is', 'is'],
    ['less', 'before'],
    ['at-most', 'on or before'],
    ['more', 'after'],
    ['at-least', 'on or after'],
    ['between', 'between'],
  ],
  enum: [
    ['any-of', 'is any of'],
    ['none-of', 'is none of'],
  ],
  boolean: [['is', 'is']],
};

/** The tests that fit a type of column, in the words the chips use. */
export const operatorsOf = (type: ColumnType): Words => [...OWN[type], ...BLANK];

export const needsValue = (operator: FilterOperator) =>
  operator !== 'empty' && operator !== 'not-empty';

export function operatorWord(type: ColumnType, operator: FilterOperator): string {
  return operatorsOf(type).find(([one]) => one === operator)?.[1] ?? operator;
}

/** The value of a rule as a chip shows it: both ends of between, or else up to two names, then how many more. */
export function valueWord<R>(column: Column<R>, rule: FilterRule): string | undefined {
  if (!needsValue(rule.operator)) return undefined;
  const values = [rule.value ?? []].flat() as (string | number | boolean)[];
  const names = values.map((value) => column.formatted(value));
  if (rule.operator === 'between') return `${names[0] ?? '…'} and ${names[1] ?? '…'}`;
  if (names.length === 0) return '…';
  const more = names.length > 2 ? ` and ${names.length - 2} more` : '';
  return `${names.slice(0, 2).join(', ')}${more}`;
}

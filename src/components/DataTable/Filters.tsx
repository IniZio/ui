import { useId, useState, type FormEvent, type ReactNode } from 'react';
import { useNarrow } from '../../narrow';
import { Button } from '../Button';
import { Checkbox } from '../Checkbox';
import { FilterBar } from '../FilterBar';
import { FilterChip } from '../FilterChip';
import { Icon } from '../Icon';
import { Input } from '../Input';
import { MenuRadioGroup, MenuRadioItem } from '../Menu';
import { Popover, PopoverSection } from '../Popover';
import { Select } from '../Select';
import type { Column } from './column.ts';
import type { FilterGroup, FilterOperator, FilterRule, FilterScalar } from './engine/types.ts';
import { needsValue, operatorsOf, operatorWord, valueWord } from './filter-words.ts';
import s from './DataTable.module.css';

/** The filter being written: a new one for a column, or the one in a place of the list. */
export type FilterDraft = { at: number | undefined; column: string };

type FiltersProps<R> = {
  columns: readonly Column<R>[];
  filter: FilterGroup;
  onFilter: (filter: FilterGroup) => void;
  draft: FilterDraft | undefined;
  onDraft: (draft: FilterDraft | undefined) => void;
};

type Values = readonly FilterScalar[];

const YES_NO = [
  { value: true, label: 'Yes' },
  { value: false, label: 'No' },
];

function ValueControl<R>({
  column,
  operator,
  values,
  onValues,
}: {
  column: Column<R>;
  operator: FilterOperator;
  values: Values;
  onValues: (values: Values) => void;
}) {
  if (column.type === 'enum')
    return (
      <div className={s.picks} role="group" aria-label={column.header}>
        {(column.options ?? []).map(({ value, label }) => (
          <Checkbox
            key={label}
            checked={values.includes(value)}
            onChange={(event) =>
              onValues(
                event.currentTarget.checked
                  ? [...values, value]
                  : values.filter((one) => one !== value),
              )
            }
          >
            {label}
          </Checkbox>
        ))}
      </div>
    );
  if (column.type === 'boolean')
    return (
      <Select
        aria-label="Value"
        value={String(values[0] ?? true)}
        onChange={(event) => onValues([event.currentTarget.value === 'true'])}
      >
        {YES_NO.map(({ value, label }) => (
          <option key={label} value={String(value)}>
            {label}
          </option>
        ))}
      </Select>
    );
  const field = (label: string, at: number) => (
    <Input
      aria-label={label}
      type={column.type === 'date' ? 'date' : 'text'}
      inputMode={column.type === 'number' ? 'decimal' : undefined}
      value={String(values[at] ?? '')}
      onChange={(event) =>
        onValues([values[0] ?? '', values[1] ?? ''].with(at, event.currentTarget.value))
      }
    />
  );
  if (operator !== 'between') return field('Value', 0);
  return (
    <div className={s.between}>
      {field('From', 0)}
      {field('To', 1)}
    </div>
  );
}

/** What a field holds as the column's kind of value, or undefined when it is empty or not a number. */
function parsed<R>(column: Column<R>, value: FilterScalar | undefined): FilterScalar | undefined {
  if (value === undefined || value === '') return undefined;
  if (column.type !== 'number') return value;
  return Number.isNaN(Number(value)) ? undefined : Number(value);
}

/** Turns what the form holds into a rule, or nothing while a value is missing. */
function ruleOf<R>(
  column: Column<R>,
  operator: FilterOperator,
  values: Values,
): FilterRule | undefined {
  const base = { column: column.id, operator };
  if (!needsValue(operator)) return base;
  if (column.type === 'enum') return values.length > 0 ? { ...base, value: values } : undefined;
  const value = parsed(column, values[0] ?? (column.type === 'boolean' ? true : undefined));
  if (value === undefined) return undefined;
  if (operator !== 'between') return { ...base, value };
  const end = parsed(column, values[1]);
  return end === undefined
    ? undefined
    : { ...base, value: value <= end ? [value, end] : [end, value] };
}

/** A rule with another test. Only between has a second value, so it goes when the test does. */
function withOperator(rule: FilterRule, operator: FilterOperator): FilterRule {
  if (rule.operator !== 'between') return { ...rule, operator };
  return { ...rule, operator, value: [rule.value ?? []].flat()[0] as FilterScalar };
}

type FormProps<R> = {
  columns: readonly Column<R>[];
  first: FilterRule | undefined;
  column: string;
  id: string;
  onDone: (rule: FilterRule) => void;
  /** The buttons, for a form that is not in a popover with a footer. */
  children?: ReactNode;
};

function FilterForm<R>({ columns, first, column: given, id, onDone, children }: FormProps<R>) {
  const [columnId, setColumn] = useState(first?.column ?? given);
  const column = columns.find((one) => one.id === columnId) ?? (columns[0] as Column<R>);
  const words = operatorsOf(column.type);
  const [operator, setOperator] = useState<FilterOperator>(
    first?.operator ?? (words[0] as (typeof words)[0])[0],
  );
  const [values, setValues] = useState<Values>([first?.value ?? []].flat() as Values);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    event.stopPropagation();
    const rule = ruleOf(column, operator, values);
    if (rule) onDone(rule);
  };
  return (
    <form id={id} className={s.filterForm} onSubmit={submit}>
      <Select
        aria-label="Column"
        value={column.id}
        onChange={(event) => {
          const next = columns.find((one) => one.id === event.currentTarget.value);
          if (!next) return;
          setColumn(next.id);
          setOperator((operatorsOf(next.type)[0] as (typeof words)[0])[0]);
          setValues([]);
        }}
      >
        {columns.map((one) => (
          <option key={one.id} value={one.id}>
            {one.header}
          </option>
        ))}
      </Select>
      <Select
        aria-label="Test"
        value={operator}
        onChange={(event) => setOperator(event.currentTarget.value as FilterOperator)}
      >
        {words.map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </Select>
      {needsValue(operator) && (
        <ValueControl
          key={column.id}
          column={column}
          operator={operator}
          values={values}
          onValues={setValues}
        />
      )}
      {children}
    </form>
  );
}

const isRule = (rule: FilterRule | FilterGroup | undefined): rule is FilterRule =>
  rule !== undefined && 'column' in rule;

/** The filters as chips, with the form that adds one or changes one. */
export function Filters<R>({ columns, filter, onFilter, draft, onDraft }: FiltersProps<R>) {
  const narrow = useNarrow();
  const form = useId();
  const { rules } = filter;
  const replace = (at: number, rule: FilterRule | undefined) =>
    onFilter({ ...filter, rules: rule ? rules.with(at, rule) : rules.toSpliced(at, 1) });
  const done = (rule: FilterRule) => {
    if (draft?.at === undefined) onFilter({ ...filter, rules: [...rules, rule] });
    else replace(draft.at, rule);
    onDraft(undefined);
  };
  const edited = draft?.at === undefined ? undefined : rules[draft.at];
  const props = {
    key: `${draft?.at}-${draft?.column}-${rules.length}`,
    columns,
    first: isRule(edited) ? edited : undefined,
    column: draft?.column ?? columns[0]?.id ?? '',
    id: form,
    onDone: done,
  };
  const { key, ...rest } = props;
  // On a phone the bar opens as a sheet over everything, so the form sits in it. A popover would open under it.
  const add = narrow ? (
    <FilterForm key={key} {...rest}>
      <Button type="submit">{edited ? 'Change filter' : 'Add filter'}</Button>
    </FilterForm>
  ) : (
    <Popover
      label="Filter"
      open={draft !== undefined}
      onOpenChange={(open) =>
        onDraft(open ? { at: undefined, column: columns[0]?.id ?? '' } : undefined)
      }
      trigger={
        <Button variant="quiet">
          <Icon name="funnel" />
          Filter
        </Button>
      }
      footer={
        <>
          <Button size="sm" onClick={() => onDraft(undefined)}>
            Cancel
          </Button>
          <Button size="sm" variant="primary" type="submit" form={form}>
            Apply
          </Button>
        </>
      }
    >
      <PopoverSection>
        <FilterForm key={key} {...rest} />
      </PopoverSection>
    </Popover>
  );
  return (
    <FilterBar
      label="Filters"
      className={s.filters}
      add={add}
      mode={
        rules.length > 1 && (
          <Select
            size="sm"
            variant="quiet"
            aria-label="Match"
            value={filter.match}
            onChange={(event) =>
              onFilter({ ...filter, match: event.currentTarget.value === 'any' ? 'any' : 'all' })
            }
          >
            <option value="all">Match all</option>
            <option value="any">Match any</option>
          </Select>
        )
      }
    >
      {rules.map((rule, at) => (
        <RuleChip
          // A rule has no id. Its place and its column name it well enough for a chip.
          key={`${at}-${isRule(rule) ? rule.column : 'group'}`}
          rule={rule}
          columns={columns}
          onChange={(next) => replace(at, next)}
          onOpen={(column) => onDraft({ at, column })}
          menus={!narrow}
        />
      ))}
    </FilterBar>
  );
}

type ChipProps<R> = {
  rule: FilterRule | FilterGroup;
  columns: readonly Column<R>[];
  onChange: (rule: FilterRule | undefined) => void;
  onOpen: (column: string) => void;
  menus: boolean;
};

function RuleChip<R>({ rule, columns, onChange, onOpen, menus }: ChipProps<R>) {
  const remove = () => onChange(undefined);
  if (!isRule(rule))
    return (
      <FilterChip
        property={`${rule.rules.length} tests`}
        operator={rule.match === 'all' ? 'all of' : 'any of'}
        onRemove={remove}
      />
    );
  const column = columns.find((one) => one.id === rule.column);
  if (!column) return <FilterChip property={rule.column} onRemove={remove} />;
  const open = () => onOpen(column.id);
  return (
    <FilterChip
      property={column.header}
      operator={operatorWord(column.type, rule.operator)}
      value={valueWord(column, rule)}
      onRemove={remove}
      propertyProps={{ onClick: open }}
      operatorProps={menus ? undefined : { onClick: open }}
      valueProps={{ onClick: open }}
      operatorMenu={
        menus && (
          <MenuRadioGroup
            value={rule.operator}
            onValueChange={(operator) => onChange(withOperator(rule, operator as FilterOperator))}
          >
            {operatorsOf(column.type).map(([value, label]) => (
              <MenuRadioItem key={value} value={value}>
                {label}
              </MenuRadioItem>
            ))}
          </MenuRadioGroup>
        )
      }
    />
  );
}

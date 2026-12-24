import { useState } from 'react';
import { Button } from '../Button';
import { Checkbox } from '../Checkbox';
import { Icon } from '../Icon';
import { InputGroup } from '../InputGroup';
import { Popover, PopoverSection } from '../Popover';
import { bandedName, type Column } from './column.ts';
import { NO_LAYOUT, setHidden } from './engine/columns.ts';
import type { ColumnLayout } from './engine/types.ts';
import s from './DataTable.module.css';

/** A list this long gets a field to find a column in. */
const LONG = 12;

type ColumnListProps<R> = {
  columns: ReadonlyMap<string, Column<R>>;
  layout: ColumnLayout;
  onLayout: (layout: ColumnLayout) => void;
};

/** The columns with a checkbox each, in the order they show. */
export function ColumnList<R>({ columns, layout, onLayout }: ColumnListProps<R>) {
  const [find, setFind] = useState('');
  const wanted = find.trim().toLowerCase();
  const listed = layout.order.flatMap((id) => {
    const column = columns.get(id);
    return column && bandedName(column).toLowerCase().includes(wanted) ? [column] : [];
  });
  return (
    <Popover
      label="Columns"
      align="end"
      trigger={
        <Button variant="quiet" collapse>
          <Icon name="columns" />
          Columns
        </Button>
      }
      footer={
        <>
          <Button size="sm" variant="quiet" onClick={() => onLayout(NO_LAYOUT)}>
            Reset
          </Button>
          <Button size="sm" onClick={() => onLayout({ ...layout, hidden: [] })}>
            Show all
          </Button>
        </>
      }
    >
      <PopoverSection>
        {columns.size > LONG && (
          <InputGroup
            aria-label="Find a column"
            placeholder="Find a column"
            start={<Icon name="search" />}
            value={find}
            onChange={(event) => setFind(event.currentTarget.value)}
          />
        )}
        <div className={s.columnList} role="group" aria-label="Columns shown">
          {listed.map((column) => (
            <Checkbox
              key={column.id}
              checked={!layout.hidden.includes(column.id)}
              disabled={column.hideable === false}
              onChange={(event) =>
                onLayout(setHidden(layout, column.id, !event.currentTarget.checked))
              }
            >
              {bandedName(column)}
            </Checkbox>
          ))}
        </div>
      </PopoverSection>
    </Popover>
  );
}

import { useLayoutEffect, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { Input } from '../Input';
import { Select } from '../Select';
import type { Column, DataEditorContext } from './column.ts';
import type { CellValue } from './engine/types.ts';
import type { Editing } from './use-editing.ts';
import s from './DataTable.module.css';

export type EditorCalls = {
  type: (text: string) => void;
  put: (value: CellValue) => void;
  commit: (then: 'stay' | 'down' | 'next' | 'back' | 'blur', value?: CellValue) => void;
  cancel: () => void;
};

type EditorProps<R> = {
  column: Column<R>;
  row: R;
  editing: Editing;
  calls: EditorCalls;
  /** Names the row in the control's label. */
  rowName: string;
  id: string;
};

type ControlProps = DataEditorContext<unknown, CellValue>['controlProps'];

const FIELD = {
  text: 'text',
  number: 'text',
  date: 'date',
  enum: 'text',
  boolean: 'text',
} as const;

const BOOLEAN = [
  { value: true, label: 'Yes' },
  { value: false, label: 'No' },
];

/** A select over the column's options. The option's place stands for its value, so a number stays a number. */
function OptionEditor<R>({
  column,
  editing,
  calls,
  control,
}: EditorProps<R> & { control: ControlProps }) {
  const options = column.options ?? (column.type === 'boolean' ? BOOLEAN : []);
  return (
    <Select
      {...control}
      size="sm"
      invalid={editing.error !== undefined}
      value={options.findIndex((option) => option.value === editing.value)}
      onChange={(event) => calls.put(options[Number(event.currentTarget.value)]?.value)}
    >
      <option value={-1} disabled hidden />
      {options.map((option, at) => (
        <option key={option.label} value={at}>
          {option.label}
        </option>
      ))}
    </Select>
  );
}

function Control<R>(props: EditorProps<R> & { control: ControlProps }): ReactNode {
  const { column, row, editing, calls, control } = props;
  if (typeof column.edit === 'object' && column.edit.editor)
    return column.edit.editor({
      value: editing.value,
      row,
      onChange: calls.put,
      commit: (value) => calls.commit('stay', value),
      cancel: calls.cancel,
      controlProps: control,
    });
  if (column.type === 'enum' || column.type === 'boolean') return <OptionEditor {...props} />;
  return (
    <Input
      {...control}
      type={FIELD[column.type]}
      inputMode={column.type === 'number' ? 'decimal' : undefined}
      invalid={editing.error !== undefined}
      readOnly={editing.status === 'checking'}
      data-align={column.align}
      value={editing.text}
      onChange={(event) => calls.type(event.currentTarget.value)}
    />
  );
}

const EXITS: Readonly<Record<string, 'down' | 'next'>> = { Enter: 'down', Tab: 'next' };

/** The open editor of a cell. Enter saves and moves down, Tab saves and moves on, Escape puts the old value back. */
export function Editor<R>(props: EditorProps<R>) {
  const { column, editing, calls, rowName, id } = props;
  const box = useRef<HTMLDivElement>(null);
  const typed = useRef(editing.text);
  useLayoutEffect(() => {
    const field = box.current?.querySelector<HTMLElement>('input, select, textarea, button');
    field?.focus({ preventScroll: true });
    if (!(field instanceof HTMLInputElement) || field.type !== 'text') return;
    // A letter that opened the editor is the start of the new value, so the caret goes after it.
    if (typed.current.length === 1) field.setSelectionRange(1, 1);
    else field.select();
  }, []);
  useLayoutEffect(() => {
    // The message hangs under the cell, which may be the last one in view.
    if (editing.error !== undefined)
      document.getElementById(id)?.scrollIntoView({ block: 'nearest' });
  }, [editing.error, id]);
  const onKeyDown = (event: KeyboardEvent) => {
    event.stopPropagation();
    if (event.key === 'Escape') {
      event.preventDefault();
      return calls.cancel();
    }
    const exit = EXITS[event.key];
    if (!exit || event.nativeEvent.isComposing) return;
    event.preventDefault();
    calls.commit(exit === 'next' && event.shiftKey ? 'back' : exit);
  };
  const control: ControlProps = {
    'aria-label': `${column.header}, ${rowName}`,
    'aria-invalid': editing.error === undefined ? undefined : true,
    'aria-describedby': editing.error === undefined ? undefined : id,
  };
  return (
    <div
      ref={box}
      className={s.editor}
      data-checking={editing.status === 'checking' ? '' : undefined}
      aria-busy={editing.status === 'checking' ? true : undefined}
      onKeyDown={onKeyDown}
      onBlur={(event) => {
        // Another window or tab took focus: the editor is still where the person left it.
        if (document.activeElement === event.target) return;
        if (!event.currentTarget.contains(event.relatedTarget)) calls.commit('blur');
      }}
    >
      <Control {...props} control={control} />
      {editing.error !== undefined && (
        <p className={s.editorError} id={id}>
          {editing.error}
        </p>
      )}
    </div>
  );
}

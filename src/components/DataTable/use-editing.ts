import { useRef, useState } from 'react';
import { canEdit, withValue, type Column } from './column.ts';
import type { Model, ViewRow } from './engine/model.ts';
import { dayOf, filterColumns } from './engine/query.ts';
import type { CellValue, DataTableState } from './engine/types.ts';

/** One saved cell. */
export type DataCellEdit<R> = {
  rowId: string;
  column: string;
  value: CellValue;
  /** The row before the edit, and with the new value in it. */
  before: R;
  row: R;
};

export type OnEdit<R> = (edit: DataCellEdit<R>) => Promise<R | void> | R | void;

/** The open editor. Its text lives here, not in the cell, so it is safe when the row leaves the view. */
export type Editing = {
  key: string;
  column: string;
  /** What a text, number or date field holds. */
  text: string;
  /** What a select or a custom editor holds. */
  value: CellValue;
  status: 'open' | 'checking';
  error: string | undefined;
};

/** A saved edit, as what puts it back: the old value, and the row as it was saved. */
type Undo<R> = { rowId: string; column: string; value: CellValue; row: R };

export type EditingApi = {
  editing: Editing | undefined;
  start: (index: number, column: string, typed?: string) => boolean;
  type: (text: string) => void;
  put: (value: CellValue) => void;
  /** Checks and saves, then calls done. Nothing moves until it is saved. */
  commit: (done?: () => void, value?: CellValue) => void;
  cancel: () => void;
  /** Saves the value the last edit replaced, and says whether there was one. goTo moves to the cell and says whether the table shows it. */
  undo: (goTo: (key: string, column: string) => boolean, done: () => void) => boolean;
  release: () => void;
};

type Options<R> = {
  columns: ReadonlyMap<string, Column<R>>;
  model: Model<R>;
  state: DataTableState;
  onEdit: OnEdit<R> | undefined;
  /** The rows are an array the product keeps, so the product's next array holds the edit. */
  local: boolean;
  /** The product's own copy of a row, also when no filter shows it. */
  kept: (key: string) => R | undefined;
  say: (text: string) => void;
  /** Puts focus back in the editor that did not save. */
  refocus: () => void;
  /** The row that was edited in a column the table is ordered or filtered by. It stays put until focus leaves it. */
  held: string | undefined;
  onHeld: (key: string | undefined) => void;
};

const toField = (value: CellValue, type: string): string => {
  if (value === null || value === undefined) return '';
  if (type === 'date') return dayOf(value) ?? '';
  return String(value);
};

/** Reads what a field holds, or says why it cannot. */
function parseField<R>(
  editing: Editing,
  column: Column<R>,
): { value: CellValue; error?: undefined } | { value?: undefined; error: string } {
  if (column.type === 'enum' || column.type === 'boolean' || hasEditor(column))
    return { value: editing.value };
  const text = editing.text.trim();
  if (column.type !== 'number') return { value: text };
  if (text === '') return { value: null };
  const value = Number(text.replaceAll(',', ''));
  return Number.isNaN(value) ? { error: 'Enter a number' } : { value };
}

export const hasEditor = <R>(column: Column<R>) =>
  typeof column.edit === 'object' && column.edit.editor !== undefined;

/** Whether the order, the filter or the groups read the column, so an edit can move the row. */
function places(state: DataTableState, column: string): boolean {
  return (
    state.search.trim() !== '' ||
    state.sort.some((rule) => rule.column === column) ||
    state.groupBy.includes(column) ||
    filterColumns(state.filter).includes(column)
  );
}

const messageOf = (reason: Error | undefined) =>
  reason instanceof Error ? reason.message : 'Not saved';

export function useEditing<R>(options: Options<R>): EditingApi {
  const { columns, model, state, onEdit, local, kept, say, refocus, held, onHeld } = options;
  const [editing, setEditing] = useState<Editing | undefined>(undefined);
  const latest = useRef(editing);
  latest.current = editing;
  const undos = useRef<Undo<R>[]>([]);
  const undoing = useRef(false);
  const check = useRef<AbortController | undefined>(undefined);
  const update = (next: Editing | undefined) => {
    latest.current = next;
    setEditing(next);
  };

  const rowOf = (key: string): R | undefined => {
    const index = model.find(key);
    const view = index === undefined ? undefined : model.view(index);
    return view?.kind === 'row' ? view.row : undefined;
  };

  const start = (index: number, id: string, typed?: string) => {
    const view: ViewRow<R> | undefined = model.view(index);
    const column = columns.get(id);
    if (!onEdit || !column || view?.kind !== 'row' || !canEdit(column, view.row)) return false;
    const value = column.read(view.row);
    const text = typed ?? toField(value, column.type);
    update({ key: view.key, column: id, text, value, status: 'open', error: undefined });
    return true;
  };

  const refuse = (at: Editing, error: string, shows = true) => {
    say(error);
    if (!shows) return;
    update({ ...at, status: 'open', error });
    refocus();
  };

  const settle = (edit: DataCellEdit<R>, row: R, waits: boolean, word: string) => {
    model.patch(edit.rowId, row);
    if (waits) {
      say(`${word}. The row moves to its place when you leave it.`);
      if (!local) model.refreshTotals();
      return;
    }
    say(word);
    if (!local) model.refresh();
  };

  /** Checks and saves one value, and gives back the saved row. A row the table does not show has nothing to hold in place. */
  const save = async (
    at: Editing,
    column: Column<R>,
    before: R,
    value: CellValue,
    { word, shows }: { word: string; shows: boolean },
  ): Promise<{ row: R } | undefined> => {
    const abort = new AbortController();
    check.current = abort;
    const { signal } = abort;
    const rules = column.edit === true ? undefined : column.edit;
    try {
      const wrong = await rules?.validate?.(value, before, { signal });
      if (signal.aborted) return undefined;
      if (wrong) {
        refuse(at, wrong, shows);
        return undefined;
      }
      const row = withValue(column, before, value);
      const edit = { rowId: at.key, column: at.column, value, before, row };
      // From here on the save is on its way, so Escape no longer stops it.
      check.current = undefined;
      // Held before the product hears of it, since its new rows can come before its answer.
      const waits = shows && places(state, at.column);
      if (waits) onHeld(at.key);
      const saved = (await onEdit?.(edit)) ?? row;
      settle(edit, saved, waits, word);
      return { row: saved };
    } catch (reason) {
      onHeld(undefined);
      if (!signal.aborted) refuse(at, messageOf(reason as Error | undefined), shows);
      return undefined;
    }
  };

  const commit = (done?: () => void, given?: CellValue) => {
    const at = latest.current;
    const column = at && columns.get(at.column);
    const before = at && rowOf(at.key);
    if (!at || !column || before === undefined || at.status === 'checking') return;
    const read = given === undefined ? parseField(at, column) : { value: given, error: undefined };
    if (read.error !== undefined) return refuse(at, read.error);
    const { value } = read;
    const finish = () => {
      update(undefined);
      done?.();
    };
    if (value === column.read(before) || (value === '' && !column.read(before))) return finish();
    update({ ...at, value, status: 'checking', error: undefined });
    void save(at, column, before, value, { word: 'Saved', shows: true }).then((saved) => {
      if (!saved) return;
      undos.current.push({
        rowId: at.key,
        column: at.column,
        value: column.read(before),
        row: saved.row,
      });
      finish();
    });
  };

  const undo: EditingApi['undo'] = (goTo, done) => {
    const last = undos.current.at(-1);
    const column = last && columns.get(last.column);
    if (undoing.current) return true;
    if (!onEdit || !last || !column || latest.current) return false;
    const { rowId: key, value } = last;
    const before = rowOf(key) ?? kept(key) ?? last.row;
    const text = toField(value, column.type);
    const at: Editing = {
      key,
      column: last.column,
      text,
      value,
      status: 'checking',
      error: undefined,
    };
    const shows = goTo(key, last.column);
    if (shows) update(at);
    undoing.current = true;
    void save(at, column, before, value, { word: 'Undone', shows }).then((saved) => {
      undoing.current = false;
      if (!saved) return;
      undos.current = undos.current.filter((one) => one !== last);
      if (!shows) return;
      update(undefined);
      done();
    });
    return true;
  };

  const release = () => {
    if (held === undefined) return;
    onHeld(undefined);
    if (!local) model.refresh();
  };

  return {
    editing,
    start,
    type: (text) => editing && update({ ...editing, text, error: undefined }),
    put: (value) => editing && update({ ...editing, value, error: undefined }),
    commit,
    undo,
    cancel() {
      if (editing?.status === 'checking' && !check.current) return;
      check.current?.abort();
      check.current = undefined;
      update(undefined);
    },
    release,
  };
}

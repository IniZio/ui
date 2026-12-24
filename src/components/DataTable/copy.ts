import type { Column } from './column.ts';
import type { Model } from './engine/model.ts';
import { selectedCount } from './engine/selection.ts';
import { toTsv } from './engine/tsv.ts';
import type { RowSelection } from './engine/types.ts';
import type { Spot } from './keys.ts';

type Copied = { text: string; said: string };

const figure = (count: number) => count.toLocaleString('en');

function copyRows<R>(
  model: Model<R>,
  columns: readonly Column<R>[],
  selection: RowSelection,
): Copied {
  const ids = new Set(selection.ids);
  const count = selectedCount(selection);
  const rows = model.rowsWhere((id) => ids.has(id) === (selection.mode === 'include'));
  const text = toTsv(rows.map((row) => columns.map((column) => column.text(row))));
  const all = rows.length >= count;
  const said = all
    ? `Copied ${figure(count)} ${count === 1 ? 'row' : 'rows'}`
    : `Copied ${figure(rows.length)} of ${figure(count)} rows. The others are not loaded.`;
  return { text, said };
}

/** The selected rows that are loaded, or the text of the cell with focus. */
export function copyText<R>(
  model: Model<R>,
  columns: readonly Column<R>[],
  selection: RowSelection,
  spot: Spot,
): Copied | undefined {
  if (selectedCount(selection) > 0)
    return copyRows(
      model,
      columns.filter((column) => !column.part),
      selection,
    );
  const view = model.view(spot.row);
  const column = columns[spot.column];
  if (view?.kind !== 'row' || !column || column.part) return undefined;
  return { text: toTsv([[column.text(view.row)]]), said: 'Copied the cell' };
}

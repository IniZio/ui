import type { Column } from './column.ts';
import { bandPath } from './engine/bands.ts';
import { dayOf } from './engine/query.ts';
import type { Aggregates, CellValue, ExportCell, ExportTable } from './engine/types.ts';

/** A number, or for what is not one its text, so the mistake can be seen in the file as it is in the table. */
function figureOf(value: CellValue): ExportCell {
  const figure = Number(value);
  if (Number.isNaN(figure) && typeof value === 'string') return value;
  return Number.isFinite(figure) ? figure : null;
}

/** A value as a file keeps it: a number, a day or a yes or no as such, and the rest as the text its cell shows. */
export function exportCell<R>(column: Column<R>, value: CellValue): ExportCell {
  if (value === null || value === undefined || value === '') return null;
  if (column.type === 'number') return figureOf(value);
  if (column.type === 'boolean') return Boolean(value);
  if (column.type === 'date') return dayOf(value) ?? (value instanceof Date ? null : String(value));
  return column.formatted(value);
}

function totalCell<R>(column: Column<R>, value: number | string | null | undefined): ExportCell {
  if (value === null || value === undefined) return null;
  return column.aggregate === 'count' ? Number(value) : exportCell(column, value);
}

/** The cells of the totals row, with its name in the first one when that has no total. */
function totalCells<R>(columns: readonly Column<R>[], totals: Aggregates): ExportCell[] {
  const cells = columns.map((column) => totalCell(column, totals[column.id]));
  return cells[0] === null ? ['Total', ...cells.slice(1)] : cells;
}

/** The rows as plain cells, under their columns and bands. */
export function exportTable<R>(
  label: string,
  columns: readonly Column<R>[],
  rows: readonly R[],
  totals: Aggregates | undefined,
): ExportTable {
  return {
    label,
    columns: columns.map(({ id, header, band, type }) => ({
      id,
      header,
      band: bandPath(band),
      type,
    })),
    rows: rows.map((row) => columns.map((column) => exportCell(column, column.read(row)))),
    ...(totals && { totals: totalCells(columns, totals) }),
  };
}

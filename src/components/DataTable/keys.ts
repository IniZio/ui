import { bandAt, bandsOver, type Bands } from './engine/bands.ts';

/** Where focus is, as row and column indexes. The column heads are row -1, and each row of bands over them is one less. */
export type Spot = { row: number; column: number };

export type Bounds = {
  rows: number;
  columns: number;
  /** How many rows a page moves by. */
  page: number;
  bands: Bands;
  rtl: boolean;
};

type Press = { key: string; ctrl: boolean };

const across = (press: Press, rtl: boolean) => {
  const step = press.key === 'ArrowRight' ? 1 : -1;
  return rtl ? -step : step;
};

type Move = (at: Spot, press: Press, bounds: Bounds) => Spot;

const sideways: Move = (at, press, { rtl }) => ({ ...at, column: at.column + across(press, rtl) });

const MOVES: Readonly<Record<string, Move>> = {
  ArrowDown: (at) => ({ ...at, row: at.row + 1 }),
  ArrowUp: (at) => ({ ...at, row: at.row - 1 }),
  ArrowRight: sideways,
  ArrowLeft: sideways,
  Home: (at, { ctrl }) => ({ row: ctrl ? Math.min(at.row, 0) : at.row, column: 0 }),
  End: (at, { ctrl }, { rows, columns }) => ({
    row: ctrl ? rows - 1 : at.row,
    column: columns - 1,
  }),
  PageDown: (at, _, { page }) => ({ ...at, row: at.row + page }),
  PageUp: (at, _, { page }) => ({ ...at, row: Math.max(Math.min(at.row, 0), at.row - page) }),
};

/** The level of the bands in a head row, from 0 at the top. For the column heads it is the depth. */
export const levelAt = (row: number, { depth }: Bands) => row + depth + 1;

/** The head row a column's cell is in: itself where a band is over the column, or the column head that goes down through it. */
export const headRowAt = ({ row, column }: Spot, bands: Bands) =>
  row < -1 && levelAt(row, bands) >= bandsOver(bands, column) ? -1 : row;

/** The moves that a head with bands makes its own: up into them, down out of them, and past a whole band to a side. */
const bandMove: Move = (at, press, { bands, rtl }) => {
  const over = bandsOver(bands, at.column);
  const level = Math.min(levelAt(at.row, bands), over);
  if (press.key === 'ArrowUp') return level > 0 ? { ...at, row: level - bands.depth - 2 } : at;
  if (press.key === 'ArrowDown') return { ...at, row: at.row + 1 };
  const band = bandAt(bands, level, at.column);
  if (!band) return at;
  return { ...at, column: across(press, rtl) < 0 ? band.from - 1 : band.to };
};

const movesBand = (at: Spot, { key }: Press) =>
  key === 'ArrowUp' ? at.row < 0 : at.row < -1 && key.startsWith('Arrow');

const clamp = (value: number, low: number, high: number) => Math.min(Math.max(value, low), high);

/** Where a key moves focus to, or undefined when it is not a key that moves. It stops at the edges. */
export function moveFocus(at: Spot, press: Press, bounds: Bounds): Spot | undefined {
  const move = MOVES[press.key];
  if (!move) return undefined;
  const to = (movesBand(at, press) ? bandMove : move)(at, press, bounds);
  const row = clamp(to.row, -1 - bounds.bands.depth, bounds.rows - 1);
  const column = clamp(to.column, 0, bounds.columns - 1);
  return { row: headRowAt({ row, column }, bounds.bands), column };
}

/** The row index a line of the body was drawn for. The head rows are counted before it. */
export const rowOfLine = (line: Element, { depth }: Bands) =>
  Number(line.getAttribute('aria-rowindex')) - depth - 2;

/** Controls a cell can hold. The table keeps them out of the tab order, since the grid is one tab stop. */
const CONTROLS =
  'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]';

export const controlsIn = (cell: Element) =>
  [...cell.querySelectorAll<HTMLElement>(CONTROLS)].filter(
    (control) => !control.closest('[data-anchor]'),
  );

/** What takes focus in a cell: its one control when it has exactly one, else the cell. */
export function focusTarget(cell: HTMLElement): HTMLElement {
  if (cell.dataset.head !== undefined) return cell;
  const controls = controlsIn(cell);
  return controls.length === 1 ? (controls[0] as HTMLElement) : cell;
}

/** Controls that use the arrow keys or take text themselves. */
export const takesKeys = (element: Element) =>
  element.matches(
    'textarea, select, input:not([type="checkbox"], [type="radio"], [type="button"])',
  );

/** Leaves one tab stop in a row of cells, or none when focus belongs elsewhere. */
export function rove(row: HTMLElement, active: string | undefined) {
  for (const cell of row.querySelectorAll<HTMLElement>(':scope > [data-col]')) {
    const target = cell.dataset.col === active ? focusTarget(cell) : undefined;
    const stops = cell.dataset.free === undefined ? [cell, ...controlsIn(cell)] : [cell];
    for (const stop of stops) stop.tabIndex = stop === target ? 0 : -1;
  }
}

/** Moves focus among the controls of one cell, and says whether there was one to go to. */
export function stepInside(cell: HTMLElement, from: Element, back: boolean): boolean {
  const controls = controlsIn(cell);
  const next = controls[controls.indexOf(from as HTMLElement) + (back ? -1 : 1)];
  next?.focus();
  return next !== undefined;
}

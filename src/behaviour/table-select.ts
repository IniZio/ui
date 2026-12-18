import type { Behaviour } from './behaviour';
import { pressFrame, surfaceFor } from './frame-gesture';

const TABLE = '.os-table[data-selectable]';
const FRAMED = `${TABLE}[data-frame-select]`;

function syncRows(rows: HTMLInputElement[]) {
  for (const row of rows) {
    const tr = row.closest('tr');
    tr?.toggleAttribute('data-selected', row.checked);
    if (row.checked) tr?.setAttribute('aria-selected', 'true');
    else tr?.removeAttribute('aria-selected');
  }
}

function syncAll(all: HTMLInputElement | null, count: number, total: number) {
  if (!all) return;
  all.checked = count > 0 && count === total;
  all.indeterminate = count > 0 && count < total;
  all.toggleAttribute('data-indeterminate', all.indeterminate);
}

function syncBar(table: HTMLTableElement, count: number) {
  const bar = table.dataset.selectionBar
    ? document.getElementById(table.dataset.selectionBar)
    : null;
  if (!bar) return;
  bar.hidden = count === 0;
  const figure = bar.querySelector('[data-selection-count]');
  if (figure) figure.textContent = String(count);
}

const rowBoxes = (table: HTMLTableElement) => [
  ...table.querySelectorAll<HTMLInputElement>('tbody input[data-select-row]'),
];

/** Shows the rows, the head checkbox and the selection bar as the row checkboxes say. */
function refresh(table: HTMLTableElement) {
  const rows = rowBoxes(table);
  syncRows(rows);
  const count = rows.filter((row) => row.checked).length;
  syncAll(
    table.querySelector<HTMLInputElement>('thead input[data-select-all]'),
    count,
    rows.length,
  );
  syncBar(table, count);
}

/** The rows a frame selects: those with a checkbox that is not disabled. */
const framedRows = (table: HTMLTableElement) =>
  rowBoxes(table).flatMap((box) => {
    const row = box.closest('tr');
    return row && !box.disabled ? [row] : [];
  });

const boxOf = (row: Element) => row.querySelector<HTMLInputElement>('input[data-select-row]');

/**
 * In a selectable table, a row's checkbox marks the row selected, and the checkbox in the head selects
 * or clears every row and shows a dash while only some are. The element named by the table's
 * data-selection-bar is shown while a row is selected, and its data-selection-count holds the count.
 * Marked data-frame-select too, a mouse drag from blank space or a row draws a frame that checks the
 * rows it spans, as Table's selection frame does.
 */
export const tableSelect: Behaviour = {
  click(event) {
    const box = event.target instanceof HTMLInputElement ? event.target : null;
    const table = box?.closest<HTMLTableElement>(TABLE);
    if (!box || !table || box.type !== 'checkbox') return;
    if (box.matches('thead input[data-select-all]'))
      for (const row of rowBoxes(table)) row.checked = box.checked;
    refresh(table);
  },
  pointerdown(event) {
    const table = surfaceFor(event.target, FRAMED) as HTMLTableElement | null;
    if (!table) return;
    pressFrame(event, {
      surface: table,
      frameClass: 'os-table-selection-frame',
      hit: 'rows',
      notStart: '[data-kind="select"]',
      items: () => framedRows(table),
      isSelected: (row) => boxOf(row)?.checked === true,
      select(next) {
        for (const row of framedRows(table)) {
          const box = boxOf(row);
          if (box) box.checked = next.has(row);
        }
        refresh(table);
      },
    });
  },
};

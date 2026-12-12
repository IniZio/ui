import type { Behaviour } from './behaviour';

const TABLE = '.os-table[data-selectable]';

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

/**
 * In a selectable table, a row's checkbox marks the row selected, and the checkbox in the head selects
 * or clears every row and shows a dash while only some are. The element named by the table's
 * data-selection-bar is shown while a row is selected, and its data-selection-count holds the count.
 */
export const tableSelect: Behaviour = {
  click(event) {
    const box = event.target instanceof HTMLInputElement ? event.target : null;
    const table = box?.closest<HTMLTableElement>(TABLE);
    if (!box || !table || box.type !== 'checkbox') return;
    const rows = [...table.querySelectorAll<HTMLInputElement>('tbody input[data-select-row]')];
    const all = table.querySelector<HTMLInputElement>('thead input[data-select-all]');
    if (box === all) for (const row of rows) row.checked = box.checked;
    syncRows(rows);
    const count = rows.filter((row) => row.checked).length;
    syncAll(all, count, rows.length);
    syncBar(table, count);
  },
};

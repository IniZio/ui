import type { Behaviour } from './behaviour';
import { pressFrame, surfaceFor } from './frame-gesture';
import { domTarget, dragEvents, pressDrag, type DragTarget } from './row-drag';
import { claim, typeOnto, type Typed } from './type-ahead';

const TABLE = '.os-table[data-selectable]';
/** A tree row's disclosure button: a press on it starts no frame and no drag. */
const DISCLOSURE = 'button.os-table-slot';
const FRAMED = `${TABLE}[data-frame-select]`;
const DRAGGED = `${TABLE}[data-row-drag], ${TABLE}[data-row-drop]`;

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

/** The word being typed, which a press or a key that is not a letter ends. */
const typed: Typed = {};

const boxOf = (row: Element) => row.querySelector<HTMLInputElement>('input[data-select-row]');

const TITLE = '.os-table-title-text';
/** Where a press on an unchecked row starts a drag: its title and its lead picture. */
const STARTS = `${TITLE}, td[data-part="lead"], .os-table-lead`;

function dragTarget(table: HTMLTableElement): DragTarget {
  return domTarget(table, {
    items: () => framedRows(table),
    name: TITLE,
    starts: STARTS,
    notStart: `[data-kind="select"], [data-kind="actions"], ${DISCLOSURE}`,
    chipClass: 'os-table-drag-chip',
    select(values) {
      for (const row of framedRows(table)) {
        const box = boxOf(row);
        if (box) box.checked = values.has(row.dataset.value ?? '');
      }
      refresh(table);
    },
  });
}

const dragTable = (element: EventTarget | null) => {
  const table = element instanceof Element ? element.closest<HTMLTableElement>(DRAGGED) : null;
  return table && dragTarget(table);
};

/** Checks the row alone, makes it the tab stop and focuses it. */
function checkOnly(table: HTMLTableElement, rows: HTMLTableRowElement[], to: HTMLTableRowElement) {
  for (const row of rows) {
    const box = boxOf(row);
    if (box) box.checked = row === to;
    if (row.hasAttribute('tabindex')) row.tabIndex = -1;
  }
  to.tabIndex = 0;
  refresh(table);
  to.focus();
}

/**
 * In a selectable table, a row's checkbox marks the row selected, and the checkbox in the head selects
 * or clears every row and shows a dash while only some are. The element named by the table's
 * data-selection-bar is shown while a row is selected, and its data-selection-count holds the count.
 * Marked data-frame-select too, a mouse drag from blank space or a row draws a frame that checks the
 * rows it spans, as Table's selection frame does.
 * Typing a name on a focused row moves to the next row whose os-table-title-text, or data-text-value, starts with it
 * and checks that row alone, as Table's does.
 * Marked data-row-drag, a drag from a checked row, or from the title or lead of an unchecked one, carries the checked
 * rows. Marked data-row-drop, a row takes a drop. Each row names itself with data-value, and the page
 * answers os-drag-data, os-drop-accepts and os-drop events from the table, as row-drag.ts describes.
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
    typed.word = undefined;
    const dragged = dragTable(event.target);
    if (dragged) pressDrag(event, dragged);
    const table = surfaceFor(event.target, FRAMED) as HTMLTableElement | null;
    if (!table) return;
    pressFrame(event, {
      surface: table,
      frameClass: 'os-table-selection-frame',
      hit: 'rows',
      notStart: table.hasAttribute('data-row-drag')
        ? `[data-kind="select"], ${DISCLOSURE}, ${STARTS}`
        : `[data-kind="select"], ${DISCLOSURE}`,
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
  keydown(event) {
    const row = event.target instanceof HTMLTableRowElement ? event.target : null;
    const table = row?.closest<HTMLTableElement>(TABLE);
    if (!row || !table || event.defaultPrevented) return;
    const rows = framedRows(table);
    if (!rows.includes(row)) return;
    claim(typed, table);
    typeOnto(
      typed,
      event,
      row,
      () => rows.map((one): [HTMLTableRowElement, HTMLElement] => [one, one]),
      TITLE,
      (to) => checkOnly(table, rows, to),
    );
  },
  ...dragEvents(dragTable),
};

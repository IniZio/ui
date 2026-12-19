import type { Behaviour } from './behaviour';
import { ask, dropItem, leave, overItem, unmark } from './row-drag';
import { chevronOf } from './sidebar-keys';

export type SidebarDrop = {
  /** Whether the link takes what is dragged. types is dataTransfer.types. */
  accepts(types: readonly string[]): boolean;
  /** Called once with what was dropped on the link. */
  onDrop(data: DataTransfer): void;
};

const LINK = '.os-sidebar-link';
const PART = `${LINK}, .os-sidebar-disclosure, .os-sidebar-more`;

/** How long a drag rests on a closed branch before it opens, in ms. */
const OPEN_MS = 600;

let resting: { row: HTMLElement; timer: ReturnType<typeof setTimeout> } | null = null;

/** The link of the row an element is part of. The chevron and the more button stand beside the link, inside the row. */
const rowAt = (element: EventTarget | null) =>
  element instanceof Element
    ? element.closest(PART)?.closest('li')?.querySelector<HTMLElement>(`:scope > ${LINK}`)
    : undefined;

/** Opens a closed branch once its row has been marked for OPEN_MS, by pressing its chevron so state the caller holds stays theirs. */
function rest(row: HTMLElement | undefined) {
  if (resting?.row === row) return;
  clearTimeout(resting?.timer);
  resting = null;
  if (!row?.hasAttribute('data-drop-target')) return;
  const timer = setTimeout(() => {
    const chevron = chevronOf(row);
    if (row.hasAttribute('data-drop-target') && chevron?.getAttribute('aria-expanded') === 'false')
      chevron.click();
  }, OPEN_MS);
  resting = { row, timer };
}

function overRow(event: DragEvent, row: HTMLElement, drop: SidebarDrop | undefined) {
  overItem(event, row, (_row, types) => drop?.accepts(types) === true);
  rest(row);
}

function dropRow(event: DragEvent, row: HTMLElement, drop: SidebarDrop | undefined) {
  rest(undefined);
  dropItem(
    event,
    row,
    (_row, types) => drop?.accepts(types) === true,
    (_row, data) => drop?.onDrop(data),
  );
}

function leaveRow(event: DragEvent) {
  if (leave(event, (row, node) => rowAt(node) === row)) rest(undefined);
}

function endDrop() {
  unmark();
  rest(undefined);
}

/** A part for the React Sidebar. Its li calls over, leave and drop for its own row only, and the document's dragend calls end. */
export const rowDrop = {
  over(event: DragEvent, li: Element, drop: SidebarDrop) {
    const row = rowAt(event.target);
    if (row?.parentElement === li) overRow(event, row, drop);
  },
  drop(event: DragEvent, li: Element, drop: SidebarDrop) {
    const row = rowAt(event.target);
    if (row?.parentElement === li) dropRow(event, row, drop);
  },
  leave: leaveRow,
  end: endDrop,
};

/** The plain HTML link whose row is marked data-drop takes a drop through os-drop-accepts and os-drop. */
const domDrop = (row: HTMLElement): SidebarDrop | undefined =>
  row.hasAttribute('data-drop')
    ? {
        accepts: (types) => ask(row, 'os-drop-accepts', { types }),
        onDrop: (data) => void ask(row, 'os-drop', { data }, false),
      }
    : undefined;

/**
 * The drop of a plain HTML sidebar. A link marked data-drop takes what is dragged over its row. The
 * page answers two bubbling events from the link: os-drop-accepts, with detail.types, which
 * preventDefault accepts, and os-drop, with detail.data. While the drag is over it, the link has
 * data-drop-target, and held for 600ms over a closed branch it opens the branch.
 */
export const sidebarDrop: Behaviour = {
  dragover(event) {
    const row = rowAt(event.target);
    if (row) overRow(event, row, domDrop(row));
  },
  dragleave: leaveRow,
  drop(event) {
    const row = rowAt(event.target);
    if (row) dropRow(event, row, domDrop(row));
  },
  dragend: endDrop,
};

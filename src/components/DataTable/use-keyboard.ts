import type { KeyboardEvent } from 'react';
import type { Band } from './engine/bands.ts';
import type { ViewRow } from './engine/model.ts';
import {
  controlsIn,
  focusTarget,
  moveFocus,
  stepInside,
  takesKeys,
  type Bounds,
  type Spot,
} from './keys.ts';

type Options<R> = {
  spot: Spot;
  column: string;
  /** The band with focus, in place of a column head. */
  band: Band | undefined;
  bounds: () => Bounds;
  view: (row: number) => ViewRow<R> | undefined;
  /** The row a row sits under, in a group or a tree. */
  parentOf: (row: number) => number | undefined;
  /** The column that opens and closes groups and tree rows. */
  lead: string | undefined;
  selection: 'single' | 'multiple' | undefined;
  selected: number;
  hasRowMenu: boolean;
  go: (to: Spot) => void;
  edit: (typed?: string) => boolean;
  /** Takes the last edit back, and says whether there was one. */
  undo: () => boolean;
  toggleOpen: (row: number) => void;
  pick: (row: number, extend: boolean) => void;
  selectAll: () => void;
  clear: () => void;
  openMenu: (key: string) => void;
  sort: (column: string, add: boolean) => void;
  resize: (column: string, by: number) => void;
  nudge: (column: string, by: -1 | 1) => void;
  nudgeBand: (band: Band, by: -1 | 1) => void;
};

type Press = KeyboardEvent<HTMLTableElement>;
/** Says whether it took the key. The first that does ends the search. */
type Step = (event: Press) => boolean;

/** One step of a resize from the keyboard, in px. */
const STEP = 16;

const command = (event: Press) => event.ctrlKey || event.metaKey;
const isMenuKey = (event: Press) =>
  event.key === 'ContextMenu' || (event.key === 'F10' && event.shiftKey);
const isCharacter = (event: Press) =>
  event.key.length === 1 && event.key !== ' ' && !command(event) && !event.altKey;
const isAcross = (event: Press) => event.key === 'ArrowLeft' || event.key === 'ArrowRight';
const isUpDown = (event: Press) => event.key === 'ArrowUp' || event.key === 'ArrowDown';
/** Focus is on the cell itself, not on a control in it. */
const onCell = (event: Press) => (event.target as HTMLElement).dataset.col !== undefined;
const took = (action: () => void) => {
  action();
  return true;
};

/** The step an arrow across makes: towards the end is 1. */
const stepOf = <R>(event: Press, { bounds }: Options<R>) =>
  (event.key === 'ArrowRight') === bounds().rtl ? -1 : 1;

/** A band has no menu, sort or width of its own. It moves. */
function bandKeys<R>(options: Options<R>, band: Band): Step {
  return (event) =>
    event.altKey &&
    event.shiftKey &&
    isAcross(event) &&
    took(() => options.nudgeBand(band, stepOf(event, options)));
}

function headKeys<R>(options: Options<R>): Step {
  const { column, band, openMenu, sort, resize, nudge } = options;
  if (band) return bandKeys(options, band);
  const withAlt: Step = (event) => {
    if (event.key === 'ArrowDown') return took(() => openMenu(column));
    if (!isAcross(event)) return false;
    const by = stepOf(event, options);
    return took(() => (event.shiftKey ? nudge(column, by) : resize(column, by * STEP)));
  };
  return (event) => {
    if (event.altKey) return withAlt(event);
    if (isMenuKey(event)) return took(() => openMenu(column));
    const presses = (event.key === 'Enter' || event.key === ' ') && onCell(event);
    return presses && took(() => sort(column, event.shiftKey));
  };
}

function branchKeys<R>({
  spot,
  column,
  bounds,
  view,
  parentOf,
  lead,
  go,
  toggleOpen,
}: Options<R>): Step {
  /** Right opens a closed group, Left closes an open one, and Left inside goes to the row above it all. */
  return (event) => {
    const row = view(spot.row);
    if (column !== lead || event.shiftKey || !row || !isAcross(event)) return false;
    const open = 'open' in row ? row.open : undefined;
    const opens = (event.key === 'ArrowRight') !== bounds().rtl;
    if (open !== undefined && open !== opens) return took(() => toggleOpen(spot.row));
    const parent = opens ? undefined : parentOf(spot.row);
    return parent !== undefined && took(() => go({ ...spot, row: parent }));
  };
}

function editKeys<R>({ spot, column, view, lead, edit, toggleOpen }: Options<R>): Step {
  const canOpen = () => {
    const row = view(spot.row);
    return (
      row?.kind === 'group' || (row?.kind === 'row' && row.open !== undefined && column === lead)
    );
  };
  return (event) => {
    if (!onCell(event)) return false;
    if (event.key === 'Enter' && canOpen()) return took(() => toggleOpen(spot.row));
    if (event.key === 'Enter' || event.key === 'F2') {
      if (edit()) return true;
      const [first] = controlsIn(event.target as HTMLElement);
      first?.focus();
      return first !== undefined;
    }
    if (event.key === 'Backspace' || event.key === 'Delete') return edit('');
    return isCharacter(event) && edit(event.key);
  };
}

function undoKeys<R>({ undo }: Options<R>): Step {
  return (event) =>
    command(event) && !event.shiftKey && !event.altKey && event.key.toLowerCase() === 'z' && undo();
}

function selectKeys<R>(options: Options<R>): Step {
  const { spot, bounds, selection, selected, go, pick, selectAll, clear } = options;
  return (event) => {
    if (!selection) return false;
    if (command(event) && event.key.toLowerCase() === 'a') return took(selectAll);
    if (event.key === ' ' && onCell(event)) return took(() => pick(spot.row, false));
    if (event.key === 'Escape' && selected > 0) return took(clear);
    if (!event.shiftKey || !isUpDown(event)) return false;
    const by = event.key === 'ArrowDown' ? 1 : -1;
    const row = Math.min(Math.max(0, spot.row + by), bounds().rows - 1);
    pick(row, true);
    return took(() => go({ ...spot, row }));
  };
}

function menuKeys<R>({ spot, view, hasRowMenu, openMenu }: Options<R>): Step {
  return (event) => {
    const row = view(spot.row);
    if (!isMenuKey(event) || !hasRowMenu || row?.kind !== 'row') return false;
    return took(() => openMenu(row.key));
  };
}

function moveKeys<R>({ spot, bounds, go }: Options<R>): Step {
  return (event) => {
    if (event.altKey) return false;
    const to = moveFocus(spot, { key: event.key, ctrl: command(event) }, bounds());
    return to !== undefined && took(() => go(to));
  };
}

/** Focus is on a control in a cell of several: Tab goes through them, and Escape goes back to the cell. */
function insideKeys(event: Press, cell: HTMLElement): boolean {
  if (event.key === 'Tab') return stepInside(cell, event.target as Element, event.shiftKey);
  if (event.key !== 'Escape' && event.key !== 'F2') return false;
  return took(() => cell.focus({ preventScroll: true }));
}

/** The keys of the grid. */
export function gridKeys<R>(options: Options<R>) {
  const steps =
    options.spot.row < 0
      ? [undoKeys(options), headKeys(options), moveKeys(options)]
      : [menuKeys, undoKeys, editKeys, selectKeys, branchKeys, moveKeys].map((keys) =>
          keys(options),
        );
  return (event: Press) => {
    const target = event.target as HTMLElement;
    const cell = target.closest<HTMLElement>('[data-col]');
    if (event.defaultPrevented || !cell || cell.closest('table') !== event.currentTarget) return;
    const own = target === cell || (focusTarget(cell) === target && !takesKeys(target));
    const handled = own ? steps.some((step) => step(event)) : insideKeys(event, cell);
    if (handled) event.preventDefault();
  };
}

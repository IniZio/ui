import { nextSelection, type SelectionGesture } from '../selection';
import type { Behaviour } from './behaviour';
import { pressFrame, surfaceFor } from './frame-gesture';
import { domTarget, dragEvents, pressDrag, type DragTarget } from './row-drag';
import { claim, typeOnto, type Typed } from './type-ahead';

/** Where a tile sits on screen, as getBoundingClientRect gives it. */
type Box = { top: number; left: number; width: number };

/**
 * The index a navigation key moves to in a grid of tiles, read from where they sit, so the rows are
 * the columns the grid shows at its width now. Left and Right step in reading order, Up and Down take
 * the tile nearest in x on the row above or below, Home and End the first and last. A move off the
 * edge stays put. Any other key gives undefined.
 */
export function tileStep(key: string, boxes: readonly Box[], at: number): number | undefined {
  const last = boxes.length - 1;
  switch (key) {
    case 'ArrowLeft':
      return Math.max(at - 1, 0);
    case 'ArrowRight':
      return Math.min(at + 1, last);
    case 'Home':
      return 0;
    case 'End':
      return last;
    case 'ArrowUp':
    case 'ArrowDown':
      return rowStep(key === 'ArrowDown', boxes, at);
    default:
      return undefined;
  }
}

function rowStep(down: boolean, boxes: readonly Box[], at: number): number {
  const here = boxes[at];
  if (!here) return at;
  const tops = boxes.flatMap(({ top }) =>
    (down ? top > here.top + 1 : top < here.top - 1) ? [top] : [],
  );
  if (tops.length === 0) return at;
  const row = down ? Math.min(...tops) : Math.max(...tops);
  const middle = here.left + here.width / 2;
  let best = at;
  let gap = Infinity;
  boxes.forEach((box, i) => {
    const distance = Math.abs(box.left + box.width / 2 - middle);
    if (Math.abs(box.top - row) <= 1 && distance < gap) [best, gap] = [i, distance];
  });
  return best;
}

/** What a key does on a focused tile: move focus, change the selection, or open the tile. */
export type TileKey =
  | { type: 'move'; to: number; gesture?: SelectionGesture<number> }
  | { type: 'select'; gesture: SelectionGesture<number> }
  | { type: 'activate' };

/**
 * The meaning of a key on the tile at index at. An arrow, Home or End moves focus and the selection
 * follows, Shift extends it, Cmd or Ctrl moves focus alone. Space toggles the tile, Cmd or Ctrl A
 * selects every tile, Escape clears the selection and Enter opens the tile.
 */
export function tileKey(
  event: KeyboardEvent,
  boxes: readonly Box[],
  at: number,
): TileKey | undefined {
  const toggle = event.metaKey || event.ctrlKey;
  const to = tileStep(event.key, boxes, at);
  if (to !== undefined) {
    const follow = !toggle || event.shiftKey;
    return {
      type: 'move',
      to,
      gesture: follow ? { type: 'pick', item: to, toggle, extend: event.shiftKey } : undefined,
    };
  }
  if (event.key === ' ')
    return { type: 'select', gesture: { type: 'pick', item: at, toggle: true } };
  if (event.key === 'Escape') return { type: 'select', gesture: { type: 'none' } };
  if (event.key === 'Enter') return { type: 'activate' };
  if (toggle && event.key.toLowerCase() === 'a')
    return { type: 'select', gesture: { type: 'all' } };
  return undefined;
}

/** A press inside one of these is the control's own, so it leaves the selection alone. */
const CONTROL =
  'a, button, input, select, textarea, label, [role="button"], [contenteditable="true"]';

const GRID = '.os-tile-grid[data-selectable]';
const GROUPS = '.os-tile-groups[data-selectable]';
const TILE = '.os-tile[role="gridcell"]';
const NAME = '.os-tile-name';
/** Where a press on an unselected tile starts a drag: its name and its picture. */
const STARTS = `${NAME}, .os-tile-frame`;
const FRAMED = `${GROUPS}[data-frame-select], ${GRID}[data-frame-select]`;
const ACTIONS = '.os-tile-actions';

/** The element that holds a tile's selection: its groups when it has them, else its grid. */
const scopeOf = (tile: Element) => tile.closest(GROUPS) ?? tile.closest(GRID);

/** The tile a Shift range starts from, per selection. */
const anchors = new WeakMap<Element, HTMLElement>();

/** The word being typed, which a press or a key that is not a letter ends. */
const typed: Typed = {};

function tilesOf(scope: Element) {
  return [...scope.querySelectorAll<HTMLElement>(TILE)].filter(
    (tile) => scopeOf(tile) === scope && tile.getAttribute('aria-disabled') !== 'true',
  );
}

function apply(grid: Element, tiles: HTMLElement[], gesture: SelectionGesture<number>) {
  const anchor = tiles.indexOf(anchors.get(grid) as HTMLElement);
  const state = {
    selected: new Set(tiles.flatMap((tile, i) => (tile.hasAttribute('data-selected') ? [i] : []))),
    anchor: anchor < 0 ? undefined : anchor,
  };
  const next = nextSelection(
    tiles.map((_, i) => i),
    state,
    gesture,
  );
  const to = next.anchor === undefined ? undefined : tiles[next.anchor];
  if (to) anchors.set(grid, to);
  tiles.forEach((tile, i) => mark(tile, next.selected.has(i)));
}

function mark(tile: HTMLElement, selected: boolean) {
  tile.toggleAttribute('data-selected', selected);
  tile.setAttribute('aria-selected', String(selected));
}

function focusTile(tiles: HTMLElement[], tile: HTMLElement, options?: FocusOptions) {
  for (const other of tiles) other.tabIndex = other === tile ? 0 : -1;
  tile.focus(options);
}

/** The selectable tile an event lands on, outside any control of its own, and its grid. */
function target(event: Event) {
  const element = event.target instanceof Element ? event.target : null;
  const tile = element?.closest<HTMLElement>(TILE);
  const grid = tile && scopeOf(tile);
  const control = element?.closest(CONTROL);
  if (!tile || !grid || (control && tile.contains(control))) return null;
  const tiles = tilesOf(grid);
  return tiles.includes(tile) ? { tile, grid, tiles } : null;
}

function dragTarget(scope: HTMLElement): DragTarget {
  return domTarget(scope, {
    items: () => tilesOf(scope),
    name: NAME,
    starts: STARTS,
    notStart: ACTIONS,
    chipClass: 'os-tile-drag-chip',
    select(values) {
      for (const tile of tilesOf(scope)) mark(tile, values.has(tile.dataset.value ?? ''));
    },
  });
}

function dragTile(element: EventTarget | null) {
  const tile = element instanceof Element ? element.closest<HTMLElement>(TILE) : null;
  const scope = tile && scopeOf(tile);
  const marked = scope?.hasAttribute('data-row-drag') || scope?.hasAttribute('data-row-drop');
  return scope instanceof HTMLElement && marked ? dragTarget(scope) : null;
}

/** Types a key on the focused tile and goes to the tile it names, as an arrow does. True when the key was type-ahead's. */
function typeTile(event: KeyboardEvent, at: NonNullable<ReturnType<typeof target>>) {
  claim(typed, at.grid);
  return typeOnto(
    typed,
    event,
    at.tile,
    () => at.tiles.map((tile, i): [number, HTMLElement] => [i, tile]),
    NAME,
    (to) => {
      const tile = at.tiles[to];
      if (tile) focusTile(at.tiles, tile);
      apply(at.grid, at.tiles, { type: 'pick', item: to });
    },
  );
}

const activate = (tile: HTMLElement) =>
  tile.dispatchEvent(new CustomEvent('os-activate', { bubbles: true }));

/**
 * Plain-HTML tile grids marked data-selectable: the tiles with role gridcell select as a table's rows
 * do, and Enter or a double click sends a bubbling os-activate event from the tile. The grids inside
 * an os-tile-groups marked data-selectable are one selection, and the arrows cross between them.
 * A grid or groups marked data-frame-select too draws a selection frame on a mouse drag, as TileGrid's does.
 * Typing a name moves to the next tile whose os-tile-name text, or data-text-value, starts with it, as TileGrid's does.
 * A grid or groups marked data-row-drag lets a drag from a selected tile, or from the name or picture of an unselected one,
 * carry the selected tiles, and marked data-row-drop lets a tile take a drop. Each tile names itself with data-value,
 * and the page answers os-drag-data, os-drop-accepts and os-drop events from the grid, as row-drag.ts describes.
 */
export const tileSelect: Behaviour = {
  click(event) {
    const at = target(event);
    if (!at || event.defaultPrevented) return;
    if (event.detail === 2) return activate(at.tile);
    const toggle = event.metaKey || event.ctrlKey;
    const item = at.tiles.indexOf(at.tile);
    apply(at.grid, at.tiles, { type: 'pick', item, toggle, extend: event.shiftKey });
    focusTile(at.tiles, at.tile);
  },
  pointerdown(event) {
    typed.word = undefined;
    const dragged = dragTile(event.target);
    if (dragged) pressDrag(event, dragged);
    const scope = surfaceFor(event.target, FRAMED);
    if (!scope) return;
    pressFrame(event, {
      surface: scope,
      frameClass: 'os-tile-selection-frame',
      hit: 'boxes',
      notStart: scope.hasAttribute('data-row-drag') ? `${ACTIONS}, ${STARTS}` : ACTIONS,
      items: () => tilesOf(scope),
      isSelected: (tile) => tile.hasAttribute('data-selected'),
      select(next) {
        for (const tile of tilesOf(scope)) mark(tile, next.has(tile));
      },
      settle(tile) {
        anchors.set(scope, tile);
        focusTile(tilesOf(scope), tile, { preventScroll: true });
      },
    });
  },
  keydown(event) {
    const at = target(event);
    if (!at || event.defaultPrevented || event.target !== at.tile) return;
    if (typeTile(event, at)) return;
    const index = at.tiles.indexOf(at.tile);
    const boxes = at.tiles.map((tile) => tile.getBoundingClientRect());
    const key = tileKey(event, boxes, index);
    if (!key) return;
    event.preventDefault();
    if (key.type === 'activate') return activate(at.tile);
    if (key.type === 'select') return apply(at.grid, at.tiles, key.gesture);
    const to = at.tiles[key.to];
    if (!to || to === at.tile) return;
    focusTile(at.tiles, to);
    if (key.gesture) apply(at.grid, at.tiles, key.gesture);
  },
  ...dragEvents(dragTile),
};

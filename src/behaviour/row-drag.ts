import { frameMode } from '../frame-maths';
import type { Behaviour } from './behaviour';
import { CONTROL } from './frame-gesture';
import { isNarrow } from './sheet';
import { titleOf } from './type-ahead';

export type RowDrag = {
  /** The data to carry, by MIME type, for the dragged values. Return null to refuse the drag. */
  data(values: ReadonlySet<string>): Record<string, string> | null;
  effect?: 'move' | 'copy' | 'link';
  /** Called once when the drag ends, dropped or not. */
  onEnd?(): void;
};

export type RowDrop = {
  /** Whether the row or tile with this value takes what is dragged. types is dataTransfer.types. */
  accepts(value: string, types: readonly string[]): boolean;
  /** Called once with the value of the row or tile the drag was dropped on, and what it carries. */
  onDrop(value: string, data: DataTransfer): void;
};

export type DragTarget = {
  surface: HTMLElement;
  drag?: RowDrag;
  drop?: RowDrop;
  items: () => HTMLElement[];
  valueOf: (item: HTMLElement) => string;
  isSelected: (item: HTMLElement) => boolean;
  select: (values: ReadonlySet<string>) => void;
  /** Holds an item's name, whose text is the drag image. */
  name: string;
  /** The parts of an unselected item where a press starts a drag. Defaults to the name. */
  starts?: string;
  /** Parts of an item, beside the controls every part shares, where a press starts no drag. */
  notStart?: string;
  chipClass: string | undefined;
};

type Live = { target: DragTarget; dragged: HTMLElement[]; drag: RowDrag };

let armed: HTMLElement | null = null;
let live: Live | null = null;
let marked: HTMLElement | null = null;

const phoneList = (surface: Element) => surface.getAttribute('data-phone') === 'list' && isNarrow();

const itemOf = (target: DragTarget, element: EventTarget | null) =>
  element instanceof Node ? target.items().find((item) => item.contains(element)) : undefined;

function disarm() {
  armed?.removeAttribute('draggable');
  armed = null;
  removeEventListener('pointerup', release, true);
  removeEventListener('pointercancel', release, true);
}

/** A native drag cancels the pointer, so an armed item stays draggable until the drag ends. */
function release() {
  if (!live) disarm();
}

/**
 * Arms the item a press landed on to be dragged: a plain primary mouse press on a selected item, or on
 * the parts of an unselected one that start a drag, away from its controls. Returns whether it did. A touch, a coarse
 * pointer and a phone list arm nothing.
 */
export function pressDrag(event: PointerEvent, target: DragTarget): boolean {
  disarm();
  const element = event.target instanceof Element ? event.target : null;
  const { drag, surface, name } = target;
  if (!drag || !element || event.pointerType !== 'mouse' || event.button !== 0) return false;
  if (frameMode(event) !== 'replace' || matchMedia('(pointer: coarse)').matches) return false;
  const item = itemOf(target, element);
  if (!item || phoneList(surface)) return false;
  const control = element.closest(target.notStart ? `${CONTROL}, ${target.notStart}` : CONTROL);
  const inName = control?.closest(name);
  if (control && item.contains(control) && !(inName && item.contains(inName))) return false;
  if (!target.isSelected(item) && !element.closest(target.starts ?? name)) return false;
  armed = item;
  item.setAttribute('draggable', 'true');
  addEventListener('pointerup', release, true);
  addEventListener('pointercancel', release, true);
  return true;
}

function chipFor(target: DragTarget, item: HTMLElement, count: number) {
  const chip = document.createElement('div');
  chip.className = target.chipClass ?? '';
  chip.textContent = count === 1 ? titleOf(item, target.name) : `${count} items`;
  document.body.append(chip);
  return chip;
}

function start(event: DragEvent, target: DragTarget) {
  const { drag } = target;
  const { dataTransfer } = event;
  const item = armed;
  if (!drag || !item || !dataTransfer || !(event.target instanceof Node)) return;
  if (!item.contains(event.target)) return;
  const items = target.items();
  const value = target.valueOf(item);
  const held = new Set(items.filter(target.isSelected).map(target.valueOf));
  const values = held.has(value) ? held : new Set([value]);
  const data = drag.data(values);
  if (!data) {
    event.preventDefault();
    disarm();
    return;
  }
  if (!held.has(value)) target.select(values);
  for (const [type, text] of Object.entries(data)) dataTransfer.setData(type, text);
  dataTransfer.effectAllowed = drag.effect ?? 'move';
  const chip = chipFor(target, item, values.size);
  dataTransfer.setDragImage(chip, 12, 12);
  setTimeout(() => chip.remove(), 0);
  const dragged = items.filter((one) => values.has(target.valueOf(one)));
  for (const one of dragged) one.setAttribute('data-dragging', '');
  live = { target, dragged, drag };
}

export const unmark = () => {
  marked?.removeAttribute('data-drop-target');
  marked = null;
};

function effectOf(allowed: string): 'move' | 'copy' | 'link' {
  const lower = allowed.toLowerCase();
  return (['move', 'copy', 'link'] as const).find((effect) => lower.includes(effect)) ?? 'move';
}

type Takes = (item: HTMLElement, types: readonly string[]) => boolean;

function takes(target: DragTarget, item: HTMLElement, types: readonly string[]) {
  return (
    !item.hasAttribute('data-dragging') &&
    target.drop?.accepts(target.valueOf(item), types) === true
  );
}

/** A dragover on item. When takes accepts it the event is accepted and item gets the page's one data-drop-target mark, else the mark clears and the event is left alone. */
export function overItem(event: DragEvent, item: HTMLElement | undefined, takes: Takes) {
  const { dataTransfer } = event;
  if (!dataTransfer) return;
  if (!item || !takes(item, [...dataTransfer.types])) {
    unmark();
    return;
  }
  event.preventDefault();
  dataTransfer.dropEffect = effectOf(dataTransfer.effectAllowed);
  if (marked === item) return;
  unmark();
  marked = item;
  item.setAttribute('data-drop-target', '');
}

/** Clears the mark when a drag leaves the marked item, and returns whether it did. part tells which nodes are the item's. */
export function leave(
  event: DragEvent,
  part: (item: HTMLElement, node: Node) => boolean = (item, node) => item.contains(node),
) {
  const { target, relatedTarget } = event;
  if (!marked || !(target instanceof Node) || !part(marked, target)) return false;
  if (relatedTarget instanceof Node && part(marked, relatedTarget)) return false;
  unmark();
  return true;
}

/** A drop on item: clears the mark, and when takes says the item accepts it, takes the event and calls onDrop with the data. */
export function dropItem(
  event: DragEvent,
  item: HTMLElement | undefined,
  takes: Takes,
  onDrop: (item: HTMLElement, data: DataTransfer) => void,
) {
  const { dataTransfer } = event;
  unmark();
  if (!item || !dataTransfer || !takes(item, [...dataTransfer.types])) return;
  event.preventDefault();
  onDrop(item, dataTransfer);
}

function over(event: DragEvent, target: DragTarget) {
  if (target.drop)
    overItem(event, itemOf(target, event.target), (item, types) => takes(target, item, types));
}

function drop(event: DragEvent, target: DragTarget) {
  dropItem(
    event,
    itemOf(target, event.target),
    (item, types) => takes(target, item, types),
    (item, data) => target.drop?.onDrop(target.valueOf(item), data),
  );
}

function finish() {
  unmark();
  disarm();
  if (!live) return;
  const ended = live;
  live = null;
  for (const item of ended.dragged) item.removeAttribute('data-dragging');
  ended.drag.onEnd?.();
}

export function dragEvents(find: (target: EventTarget | null) => DragTarget | null): Behaviour {
  return {
    dragstart(event) {
      const target = find(event.target);
      if (target) start(event, target);
    },
    dragover(event) {
      const target = find(event.target);
      if (target) over(event, target);
    },
    dragleave: leave,
    drop(event) {
      const target = find(event.target);
      if (target) drop(event, target);
    },
    dragend: finish,
  };
}

export function ask<T>(surface: HTMLElement, type: string, detail: T, cancelable = true) {
  const event = new CustomEvent(type, { bubbles: true, cancelable, detail });
  surface.dispatchEvent(event);
  return event.defaultPrevented;
}

/**
 * A part of the plain HTML layer. Its root marked data-row-drag lets a drag carry the selection, and
 * marked data-row-drop lets its items take a drop. Each item names itself with data-value. The page
 * answers three bubbling events from the root: os-drag-data, with detail.values and a detail.data
 * object to fill by MIME type, which preventDefault refuses; os-drop-accepts, with detail.value and
 * detail.types, which preventDefault accepts; and os-drop, with detail.value and detail.data.
 */
export function domTarget(
  surface: HTMLElement,
  part: Pick<DragTarget, 'items' | 'select' | 'name' | 'starts' | 'notStart' | 'chipClass'>,
): DragTarget {
  const drag: RowDrag = {
    data(values) {
      const data: Record<string, string> = {};
      return ask(surface, 'os-drag-data', { values, data }) ? null : data;
    },
  };
  const drop: RowDrop = {
    accepts: (value, types) => ask(surface, 'os-drop-accepts', { value, types }),
    onDrop: (value, data) => void ask(surface, 'os-drop', { value, data }, false),
  };
  return {
    ...part,
    surface,
    drag: surface.hasAttribute('data-row-drag') ? drag : undefined,
    drop: surface.hasAttribute('data-row-drop') ? drop : undefined,
    valueOf: (item) => item.dataset.value ?? '',
    isSelected: (item) => item.hasAttribute('data-selected'),
  };
}

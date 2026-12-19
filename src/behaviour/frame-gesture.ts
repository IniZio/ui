import {
  crossedBy,
  edgeSpeed,
  frameMode,
  frameOf,
  framedSelection,
  passedThreshold,
  type FrameHit,
  type FrameMode,
  type Point,
} from '../frame-maths';

/** What a part tells the frame gesture: where its items are, how a frame hits them, and how to select. */
export type FrameTarget = {
  /** The part's root. The frame is drawn inside it, and it carries data-framing while a frame is live. */
  surface: HTMLElement;
  frameClass: string | undefined;
  hit: FrameHit;
  /** Parts of an item, beside the controls every part shares, where a press does not start a frame. */
  notStart?: string;
  /** The selectable items, in the order they show. */
  items: () => HTMLElement[];
  isSelected: (item: HTMLElement) => boolean;
  select: (next: ReadonlySet<HTMLElement>) => void;
  /** Called as the frame shows, to hold the focus stop where it is while the selection changes. */
  begin?: () => void;
  /** Makes the item the focus stop after a frame. */
  settle?: (item: HTMLElement) => void;
};

export const CONTROL =
  'a, button, input, textarea, select, label, [role="button"], [contenteditable]:not([contenteditable="false"])';

/** The data shape of one press, from pointerdown until it is a click, a frame, or cancelled. */
type Press = {
  target: FrameTarget;
  pointerId: number;
  /** The start, from the surface's corner, so it stays on the content as the view scrolls. */
  anchor: Point;
  from: Point;
  pointer: Point;
  mode: FrameMode;
  held: ReadonlySet<HTMLElement>;
  shown: ReadonlySet<HTMLElement>;
  /** Pressed on no item, where a click with no modifier clears the selection. */
  blank: boolean;
  scroller: Element;
  /** The view scrolls only once the pointer has been out of the edge zones. */
  armed: boolean;
};

type Gesture =
  | { phase: 'idle' }
  | { phase: 'pending'; press: Press }
  | { phase: 'live'; press: Press; frame: HTMLElement; tick: number; last: number };

let gesture: Gesture = { phase: 'idle' };

const isMac = () => /Mac|iPhone|iPad/.test(navigator.userAgent);

const scrolls = (element: Element) =>
  /auto|scroll|overlay/.test(getComputedStyle(element).overflowY);

/** What scrolls as the pointer nears an edge: the nearest ancestor that overflows now, else the page. */
function scrollerOf(element: Element): Element {
  for (let at = element.parentElement; at; at = at.parentElement)
    if (scrolls(at) && at.scrollHeight > at.clientHeight) return at;
  return document.scrollingElement ?? document.documentElement;
}

/**
 * The surface's ground: the nearest ancestor styled to scroll, whether or not it overflows now. A
 * surface with no ground but the page has no blank space outside itself.
 */
function groundOf(surface: Element): Element | null {
  for (let at = surface.parentElement; at && at !== document.body; at = at.parentElement)
    if (scrolls(at)) return at;
  return null;
}

const isPage = (scroller: Element) => scroller === document.scrollingElement;

/** The part of the screen the scroller shows. */
function viewOf(scroller: Element) {
  if (isPage(scroller)) return { top: 0, bottom: innerHeight, left: 0, right: innerWidth };
  const box = scroller.getBoundingClientRect();
  const top = box.top + scroller.clientTop;
  const left = box.left + scroller.clientLeft;
  return { top, left, bottom: top + scroller.clientHeight, right: left + scroller.clientWidth };
}

/** Whether a press on the element itself, where it has a scrollbar, lands on that scrollbar. */
function onScrollbar(element: Element, event: PointerEvent) {
  if (event.target !== element || isPage(element)) return false;
  const view = viewOf(element);
  return event.clientX >= view.right || event.clientY >= view.bottom;
}

/**
 * Whether a press on the target is on the surface's blank space: its ground, or an element between the
 * ground and the surface that holds the surface, as a wrapper's padding. Anything else in the ground,
 * as a toolbar beside the surface, is not.
 */
function blankOf(surface: Element, target: Element): boolean {
  const ground = groundOf(surface);
  return ground !== null && ground.contains(target) && target.contains(surface);
}

/** Every surface that draws a frame, from either layer. */
export const SURFACE = '[data-frame-select]';

/**
 * The surface a press belongs to, of those matching the selector: the one it is inside, or the one
 * whose blank space it is on. A press on blank space two surfaces share, as the ground of both,
 * belongs to neither.
 */
export function surfaceFor(target: EventTarget | null, selector: string): HTMLElement | null {
  if (!(target instanceof Element)) return null;
  const inside = target.closest<HTMLElement>(selector);
  if (inside) return inside;
  const owners = [...target.querySelectorAll<HTMLElement>(SURFACE)].filter((surface) =>
    blankOf(surface, target),
  );
  const [owner] = owners;
  return owners.length === 1 && owner?.matches(selector) ? owner : null;
}

/** The element under a press that may start a frame, or null for one that may not. */
function startOf(event: PointerEvent, target: FrameTarget): Element | null {
  if (event.pointerType !== 'mouse' || event.button !== 0 || (event.ctrlKey && isMac()))
    return null;
  const element = event.target instanceof Element ? event.target : null;
  const notStart = target.notStart ? `${CONTROL}, ${target.notStart}` : CONTROL;
  const control = element?.closest(notStart);
  if (!element || (control && target.surface.contains(control))) return null;
  return onScrollbar(element, event) ? null : element;
}

/**
 * Starts a press that may become a frame: a primary mouse press on blank space or on an item away
 * from its controls, and not a plain press on an item already selected. Returns whether it did.
 */
export function pressFrame(event: PointerEvent, target: FrameTarget): boolean {
  const element = gesture.phase === 'idle' ? startOf(event, target) : null;
  if (!element) return false;
  const items = target.items();
  const item = items.find((candidate) => candidate.contains(element));
  const mode = frameMode(event);
  if (item && mode === 'replace' && target.isSelected(item)) return false;
  const box = target.surface.getBoundingClientRect();
  const from = { x: event.clientX, y: event.clientY };
  const scroller = scrollerOf(target.surface);
  const held = new Set(items.filter(target.isSelected));
  gesture = {
    phase: 'pending',
    press: {
      target,
      pointerId: event.pointerId,
      anchor: { x: from.x - box.left, y: from.y - box.top },
      from,
      pointer: from,
      mode,
      held,
      shown: held,
      blank: !item,
      scroller,
      armed: edgeSpeed(from.y, viewOf(scroller)) === 0,
    },
  };
  listen(true);
  return true;
}

const LISTENERS: [string, (event: never) => void, boolean][] = [
  ['pointermove', move, true],
  ['pointerup', up, true],
  ['pointercancel', cancel, true],
  ['lostpointercapture', lost, true],
  ['keydown', key, true],
  ['blur', cancel, false],
  ['dragstart', prevent, true],
  ['selectstart', prevent, true],
  ['scroll', redraw, true],
];

function listen(on: boolean) {
  for (const [type, listener, capture] of LISTENERS) {
    if (on) addEventListener(type, listener as EventListener, capture);
    else removeEventListener(type, listener as EventListener, capture);
  }
}

function prevent(event: Event) {
  event.preventDefault();
}

const ours = (event: PointerEvent) =>
  gesture.phase !== 'idle' && event.pointerId === gesture.press.pointerId;

function move(event: PointerEvent) {
  if (!ours(event) || gesture.phase === 'idle') return;
  const { press } = gesture;
  press.pointer = { x: event.clientX, y: event.clientY };
  if (gesture.phase === 'pending') {
    if (!passedThreshold(press.from, press.pointer)) return;
    goLive(press);
  }
  redraw();
  scrollAtEdges();
}

function goLive(press: Press) {
  const { surface, frameClass } = press.target;
  const frame = document.createElement('div');
  frame.className = frameClass ?? '';
  frame.setAttribute('aria-hidden', 'true');
  surface.append(frame);
  surface.setAttribute('data-framing', '');
  getSelection()?.removeAllRanges();
  press.target.begin?.();
  gesture = { phase: 'live', press, frame, tick: 0, last: 0 };
  try {
    surface.setPointerCapture(press.pointerId);
  } catch {
    // A pointer the page made up, as a story's play does, cannot be captured; the frame works without.
  }
}

/** The pointer, kept inside the scroller's content, so the frame never makes the content taller. */
function clampToContent(point: Point, scroller: Element): Point {
  const view = viewOf(scroller);
  const top = view.top - scroller.scrollTop;
  const left = view.left - scroller.scrollLeft;
  return {
    x: Math.min(Math.max(point.x, left), left + scroller.scrollWidth - 1),
    y: Math.min(Math.max(point.y, top), top + scroller.scrollHeight - 1),
  };
}

function redraw() {
  if (gesture.phase !== 'live') return;
  const { press, frame } = gesture;
  const { target } = press;
  const box = target.surface.getBoundingClientRect();
  const from = { x: box.left + press.anchor.x, y: box.top + press.anchor.y };
  const rect = frameOf(from, clampToContent(press.pointer, press.scroller));
  const origin = { x: box.left + target.surface.clientLeft, y: box.top + target.surface.clientTop };
  Object.assign(frame.style, {
    left: `${rect.left - origin.x}px`,
    top: `${rect.top - origin.y}px`,
    width: `${rect.right - rect.left}px`,
    height: `${rect.bottom - rect.top}px`,
  });
  const items = target.items();
  const hits = crossedBy(
    rect,
    items.map((item) => item.getBoundingClientRect()),
    target.hit,
  );
  const next = framedSelection(
    press.held,
    hits.map((i) => items[i] as HTMLElement),
    press.mode,
  );
  if (sameSet(next, press.shown)) return;
  press.shown = next;
  target.select(next);
}

const sameSet = <T>(a: ReadonlySet<T>, b: ReadonlySet<T>) =>
  a.size === b.size && [...a].every((item) => b.has(item));

function scrollAtEdges() {
  if (gesture.phase !== 'live') return;
  const { press } = gesture;
  const speed = edgeSpeed(press.pointer.y, viewOf(press.scroller));
  if (speed === 0) press.armed = true;
  if (!press.armed || speed === 0 || gesture.tick) return;
  gesture.last = performance.now();
  gesture.tick = requestAnimationFrame(step);
}

function step(now: number) {
  if (gesture.phase !== 'live') return;
  const { press } = gesture;
  const speed = edgeSpeed(press.pointer.y, viewOf(press.scroller));
  gesture.tick = 0;
  if (speed === 0) return;
  const by = (speed * Math.min(now - gesture.last, 50)) / 1000;
  gesture.last = now;
  if (isPage(press.scroller)) scrollBy(0, by);
  else press.scroller.scrollTop += by;
  redraw();
  gesture.tick = requestAnimationFrame(step);
}

function up(event: PointerEvent) {
  if (!ours(event) || gesture.phase === 'idle') return;
  const { press } = gesture;
  if (gesture.phase === 'pending') {
    end();
    if (press.blank && press.mode === 'replace' && press.held.size > 0)
      press.target.select(new Set());
    return;
  }
  end();
  swallowClick();
  const { target, shown } = press;
  const under = document.elementFromPoint(event.clientX, event.clientY);
  const items = target.items().filter((item) => shown.has(item));
  const stop = items.find((item) => under && item.contains(under)) ?? items.at(-1);
  if (stop) target.settle?.(stop);
}

/** Ends the gesture and takes the frame away; the selection stays as it is. */
function end() {
  if (gesture.phase === 'idle') return;
  const ended = gesture;
  gesture = { phase: 'idle' };
  listen(false);
  if (ended.phase !== 'live') return;
  cancelAnimationFrame(ended.tick);
  ended.frame.remove();
  const { surface } = ended.press.target;
  surface.removeAttribute('data-framing');
  if (surface.hasPointerCapture(ended.press.pointerId))
    surface.releasePointerCapture(ended.press.pointerId);
}

/** Puts back the selection held at the press. */
function cancel() {
  if (gesture.phase === 'idle') return;
  const { press } = gesture;
  end();
  swallowClick();
  if (!sameSet(press.shown, press.held)) press.target.select(press.held);
}

function lost(event: PointerEvent) {
  if (ours(event) && gesture.phase === 'live') cancel();
}

function key(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    event.preventDefault();
    event.stopPropagation();
    cancel();
  } else if (gesture.phase === 'live') {
    event.preventDefault();
    event.stopPropagation();
  }
}

/** The click a frame's release makes is the frame's, so nothing else acts on it. */
function swallowClick() {
  const swallow = (event: Event) => {
    event.preventDefault();
    event.stopImmediatePropagation();
    done();
  };
  const done = () => {
    removeEventListener('click', swallow, true);
    removeEventListener('pointerdown', done, true);
  };
  addEventListener('click', swallow, true);
  addEventListener('pointerdown', done, true);
}

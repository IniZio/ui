/** A box on screen in px, as getBoundingClientRect gives it. */
export type Rect = { top: number; right: number; bottom: number; left: number };
export type Point = { x: number; y: number };

/** How far, in px on either axis, a press moves before it draws a frame. Less is a click. */
export const FRAME_THRESHOLD = 4;

export const passedThreshold = (from: Point, to: Point): boolean =>
  Math.abs(to.x - from.x) >= FRAME_THRESHOLD || Math.abs(to.y - from.y) >= FRAME_THRESHOLD;

/** The frame between the point a drag started from and the pointer. */
export const frameOf = (from: Point, to: Point): Rect => ({
  top: Math.min(from.y, to.y),
  bottom: Math.max(from.y, to.y),
  left: Math.min(from.x, to.x),
  right: Math.max(from.x, to.x),
});

/** How a frame hits items: rows by their vertical span alone, boxes by both axes. */
export type FrameHit = 'rows' | 'boxes';

/** The indices of the items the frame crosses. */
export function crossedBy(frame: Rect, items: readonly Rect[], hit: FrameHit): number[] {
  return items.flatMap((item, i) => {
    const down = item.top < frame.bottom && item.bottom > frame.top;
    const across = hit === 'rows' || (item.left < frame.right && item.right > frame.left);
    return down && across ? [i] : [];
  });
}

/** What a frame does with the selection held at the press: replaces it, adds to it, or toggles against it. */
export type FrameMode = 'replace' | 'add' | 'toggle';

/** The mode the modifiers held at the press give. Cmd or Ctrl wins over Shift. */
export const frameMode = (keys: { shiftKey: boolean; metaKey: boolean; ctrlKey: boolean }) =>
  (keys.metaKey || keys.ctrlKey ? 'toggle' : keys.shiftKey ? 'add' : 'replace') as FrameMode;

/** The selection while a frame crosses these items. */
export function framedSelection<T>(
  held: ReadonlySet<T>,
  crossed: readonly T[],
  mode: FrameMode,
): Set<T> {
  if (mode === 'replace') return new Set(crossed);
  const next = new Set(held);
  for (const item of crossed) {
    if (mode === 'toggle' && held.has(item)) next.delete(item);
    else next.add(item);
  }
  return next;
}

/** The band inside a scroll area's top and bottom edges where a live frame scrolls it. */
export const EDGE_ZONE = 32;
export const EDGE_SPEED = 480;
export const MAX_EDGE_SPEED = 1200;
/** px/s gained for each px the pointer is past the edge. */
const EDGE_GAIN = 12;

/**
 * The speed in px/s a live frame scrolls the view at, negative up: the edge speed inside an edge zone,
 * faster the further past the edge, up to the cap, and 0 away from the edges.
 */
export function edgeSpeed(y: number, view: { top: number; bottom: number }): number {
  const speed = (past: number) =>
    Math.min(MAX_EDGE_SPEED, EDGE_SPEED + Math.max(0, past) * EDGE_GAIN);
  if (y < view.top + EDGE_ZONE) return -speed(view.top - y);
  if (y > view.bottom - EDGE_ZONE) return speed(y - view.bottom);
  return 0;
}

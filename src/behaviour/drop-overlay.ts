import type { Behaviour } from './behaviour';

const OVERLAY = '.os-drop-overlay';

/** Whether a drag carries files. A dragged text selection or link does not. Files are listed in types from dragenter on. */
export const hasFiles = (event: DragEvent): boolean =>
  Array.from(event.dataTransfer?.types ?? []).includes('Files');

/** Counts dragenter and dragleave pairs. A child under the pointer fires its own pair, so the drag is over while the count is above 0. */
export type DragDepth = { enter(): void; leave(): void; reset(): void };

export function dragDepth(onChange: (active: boolean) => void): DragDepth {
  let depth = 0;
  const set = (next: number) => {
    const was = depth > 0;
    depth = Math.max(0, next);
    if (depth > 0 !== was) onChange(depth > 0);
  };
  return { enter: () => set(depth + 1), leave: () => set(depth - 1), reset: () => set(0) };
}

/**
 * Reports whether a file drag is over target, and lets files drop on it: dragover and drop are cancelled
 * for a file drag, or the browser would open the file. Returns the cleanup.
 */
export function trackFileDrag(
  target: EventTarget,
  onChange: (active: boolean) => void,
): () => void {
  const depth = dragDepth(onChange);
  const on = (type: string, listener: (event: DragEvent) => void) => {
    const wrapped = (event: Event) =>
      event instanceof DragEvent && hasFiles(event) && listener(event);
    target.addEventListener(type, wrapped);
    return () => target.removeEventListener(type, wrapped);
  };
  const stops = [
    on('dragenter', depth.enter),
    on('dragleave', depth.leave),
    on('dragover', (event) => event.preventDefault()),
    on('drop', (event) => {
      event.preventDefault();
      depth.reset();
    }),
  ];
  return () => {
    depth.reset();
    for (const stop of stops) stop();
  };
}

const depths = new WeakMap<HTMLElement, DragDepth>();

/** What the overlay covers: its container, or the document for a fixed one. */
const targetOf = (overlay: HTMLElement): Node =>
  overlay.hasAttribute('data-fixed') ? document : (overlay.parentElement ?? overlay);

const overlaysAt = (event: DragEvent): HTMLElement[] =>
  event.target instanceof Node && hasFiles(event)
    ? [...document.querySelectorAll<HTMLElement>(OVERLAY)].filter((overlay) =>
        targetOf(overlay).contains(event.target as Node),
      )
    : [];

function depthOf(overlay: HTMLElement): DragDepth {
  let depth = depths.get(overlay);
  if (!depth) {
    depth = dragDepth((active) => {
      overlay.toggleAttribute('data-active', active);
      const status = overlay.querySelector(':scope > [role="status"]');
      const part = (name: string) =>
        overlay.querySelector(`.os-drop-overlay-${name}`)?.textContent ?? '';
      const text = [part('label'), part('description')].filter(Boolean).join('. ');
      if (status) status.textContent = active ? text : '';
    });
    depths.set(overlay, depth);
  }
  return depth;
}

/** Plain-HTML drop overlays: a file drag over the overlay's container, or the window for data-fixed, sets data-active and fills its live region. */
export const dropOverlay: Behaviour = {
  dragenter: (event) => overlaysAt(event).forEach((overlay) => depthOf(overlay).enter()),
  dragleave: (event) => overlaysAt(event).forEach((overlay) => depthOf(overlay).leave()),
  dragover: (event) => {
    if (overlaysAt(event).length > 0) event.preventDefault();
  },
  drop: (event) => {
    const hit = overlaysAt(event);
    if (hit.length === 0) return;
    event.preventDefault();
    hit.forEach((overlay) => depthOf(overlay).reset());
  },
};

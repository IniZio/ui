import { useCallback, useLayoutEffect, useRef, type Ref } from 'react';
import { attachRef } from './attach-ref';
import { dragEvents, pressDrag, type DragTarget } from './behaviour/row-drag';

/** Lets a press on a selected row, or on the name or picture of one, drag the selection, and lets rows take a drop. Returns the root's ref. */
export function useRowDrag<T extends HTMLElement>(
  on: boolean,
  target: (surface: HTMLElement) => DragTarget,
  ref: Ref<T> | undefined,
) {
  const surface = useRef<HTMLElement | null>(null);
  const latest = useRef(target);
  useLayoutEffect(() => {
    latest.current = target;
  });
  useLayoutEffect(() => {
    if (!on) return;
    const find = (element: EventTarget | null) => {
      const root = surface.current;
      return root && element instanceof Node && root.contains(element)
        ? latest.current(root)
        : null;
    };
    const press = (event: PointerEvent) => {
      const found = find(event.target);
      if (found) pressDrag(event, found);
    };
    const events = Object.entries(dragEvents(find)) as [string, EventListener][];
    document.addEventListener('pointerdown', press);
    for (const [type, listener] of events) document.addEventListener(type, listener);
    return () => {
      document.removeEventListener('pointerdown', press);
      for (const [type, listener] of events) document.removeEventListener(type, listener);
    };
  }, [on]);
  return useCallback(
    (element: T | null) => {
      surface.current = element;
      return attachRef(ref, element);
    },
    [ref],
  );
}

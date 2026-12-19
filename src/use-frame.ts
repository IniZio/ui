import { useCallback, useLayoutEffect, useRef, type Ref } from 'react';
import { attachRef } from './attach-ref';
import { pressFrame, surfaceFor, SURFACE, type FrameTarget } from './behaviour/frame-gesture';

/** Lets a press on a part's root or the blank space around it draw a selection frame, and returns the root's ref. */
export function useFrame<T extends HTMLElement>(
  on: boolean,
  target: (surface: HTMLElement) => FrameTarget,
  ref: Ref<T> | undefined,
) {
  const surface = useRef<HTMLElement | null>(null);
  const latest = useRef(target);
  useLayoutEffect(() => {
    latest.current = target;
  });
  useLayoutEffect(() => {
    if (!on) return;
    const press = (event: PointerEvent) => {
      const element = surface.current;
      if (element && surfaceFor(event.target, SURFACE) === element)
        pressFrame(event, latest.current(element));
    };
    document.addEventListener('pointerdown', press);
    return () => document.removeEventListener('pointerdown', press);
  }, [on]);
  return useCallback(
    (element: T | null) => {
      surface.current = element;
      return attachRef(ref, element);
    },
    [ref],
  );
}

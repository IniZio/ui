import { useCallback, useLayoutEffect, useRef, type Ref } from 'react';
import { attachRef } from './attach-ref';
import { pressFrame, pressedOn, type FrameTarget } from './behaviour/frame-gesture';

/**
 * Lets a press on a part's root, or on the blank space of the scroll area that holds it, draw a
 * selection frame. Returns the ref for the root, which also hands the element to the caller's ref.
 */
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
      if (element && pressedOn(element, event.target)) pressFrame(event, latest.current(element));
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

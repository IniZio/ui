import { useState, type PointerEvent } from 'react';

/** True while the last input was a key, so an overlay opened or closed from the keyboard shows at once. */
let keyboard = false;
/** The part the latest pointer press landed in, by its useMoves token. A key, a resize or a press elsewhere clears it. */
let pressed: object | null = null;

if (typeof document !== 'undefined') {
  document.addEventListener(
    'keydown',
    () => {
      keyboard = true;
      pressed = null;
    },
    true,
  );
  document.addEventListener(
    'pointerdown',
    () => {
      keyboard = false;
      pressed = null;
    },
    true,
  );
  window.addEventListener('resize', () => (pressed = null));
}

/** Whether the overlay's latest open or close came from the keyboard. It is read when open changes. */
export function useInstant(open: boolean): boolean {
  const [seen, setSeen] = useState({ open, instant: false });
  if (seen.open !== open) {
    const next = { open, instant: keyboard };
    setSeen(next);
    return next.instant;
  }
  return seen.instant;
}

/** Props for a part's root: data-moves while its layout may move, and the handler that notes a press in it. */
export type MovesProps<E extends Element = HTMLElement> = {
  'data-moves': '' | undefined;
  onPointerDownCapture: (event: PointerEvent<E>) => void;
};

/**
 * Marks a part whose layout may move, for its stylesheet to read as [data-moves]. It is set when value
 * changes after a pointer press inside the part, and cleared when value changes after a key, a resize, a
 * press elsewhere or none. Spread the props on the part's root. It passes a press on to the given handler.
 */
export function useMoves<T, E extends Element = HTMLElement>(
  value: T,
  onPointerDownCapture?: (event: PointerEvent<E>) => void,
): MovesProps<E> {
  const [token] = useState(() => ({}));
  const [seen, setSeen] = useState({ value, moves: false });
  let moves = seen.moves;
  if (!Object.is(seen.value, value)) {
    moves = pressed === token;
    setSeen({ value, moves });
  }
  return {
    'data-moves': moves ? '' : undefined,
    onPointerDownCapture: (event) => {
      pressed = token;
      onPointerDownCapture?.(event);
    },
  };
}

import { useEffect, useState, type PointerEvent } from 'react';

/** True while the last input was a key, so an overlay opened or closed from the keyboard shows at once. */
let keyboard = false;
/** The part the latest pointer press landed in, by its useMoves token. A key, a resize or a press elsewhere clears it. */
let pressed: object | null = null;

/** The parts marked data-moves, by token, each with the setter that unmarks it. */
const marked = new Map<object, () => void>();

/** Forgets the press. Once the input's own handlers have run, unmarks every part it did not land in. */
const release = () => {
  pressed = null;
  queueMicrotask(() => {
    for (const [token, unmark] of marked) if (token !== pressed) unmark();
  });
};

if (typeof document !== 'undefined') {
  document.addEventListener(
    'keydown',
    () => {
      keyboard = true;
      release();
    },
    true,
  );
  document.addEventListener(
    'pointerdown',
    () => {
      keyboard = false;
      release();
    },
    true,
  );
  window.addEventListener('resize', release);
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
 * changes after a pointer press inside the part. It is cleared by the next key, resize or press elsewhere,
 * and when value changes with no press inside the part. Spread the props on the part's root. It passes a press on to the given handler.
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
  useEffect(() => {
    if (!moves) return;
    marked.set(token, () => setSeen((now) => ({ ...now, moves: false })));
    return () => {
      marked.delete(token);
    };
  }, [moves, token]);
  return {
    'data-moves': moves ? '' : undefined,
    onPointerDownCapture: (event) => {
      pressed = token;
      onPointerDownCapture?.(event);
    },
  };
}

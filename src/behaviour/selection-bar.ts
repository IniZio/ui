import type { Behaviour } from './behaviour';

const BAR = '.os-selection-bar';
const STOP = 'button:not(:disabled), a[href]';
const MOVES = ['Home', 'End', 'ArrowLeft', 'ArrowRight'] as const;
const MOVE_KEYS = new Set<string>(MOVES);
const isMove = (key: string): key is (typeof MOVES)[number] => MOVE_KEYS.has(key);
const NO_MODIFIER = (event: KeyboardEvent) =>
  !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey;

/**
 * Arrow keys move focus between the enabled buttons and links of a selection bar, in order: its start
 * slot, the clear button, then the actions. They stop at the ends. Home and End go to the first and
 * last. An action whose menu is open keeps its keys.
 */
export function moveInSelection(event: KeyboardEvent): void {
  const target = event.target;
  if (!(target instanceof HTMLElement) || event.defaultPrevented || !NO_MODIFIER(event)) return;
  const bar = target.closest(BAR);
  if (!bar || target.getAttribute('aria-expanded') === 'true') return;
  const stops = [...bar.querySelectorAll<HTMLElement>(STOP)].filter((stop) =>
    stop.checkVisibility(),
  );
  const at = stops.indexOf(target);
  const last = stops.length - 1;
  if (at < 0 || !isMove(event.key)) return;
  const to = { Home: 0, End: last, ArrowLeft: at - 1, ArrowRight: at + 1 }[event.key];
  event.preventDefault();
  stops[Math.min(Math.max(to, 0), last)]?.focus();
}

/** Plain-HTML selection bars: arrow keys, Home and End move between the start slot, the clear button and the actions. */
export const selectionBar: Behaviour = { keydown: moveInSelection };

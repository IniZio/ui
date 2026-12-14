import { useRef, type ComponentProps, type KeyboardEvent, type PointerEvent } from 'react';
import { cx } from '../../cx';
import s from './Separator.module.css';

export type SeparatorProps = Omit<ComponentProps<'div'>, 'children'> & {
  /** Direction of the line. Vertical stretches to the height of its row. */
  orientation?: 'horizontal' | 'vertical';
  /** Weight of the line: hairline, region rule, or the heavy rule under column heads. */
  rank?: 'line' | 'strong' | 'rule';
  /** Hides the separator from assistive technology when the layout already groups the content. */
  decorative?: boolean;
};

/** A rule between two groups of content. Hairline by default. */
export function Separator({
  orientation = 'horizontal',
  rank = 'line',
  decorative = false,
  className,
  ...rest
}: SeparatorProps) {
  const a11y = decorative
    ? { role: 'none' }
    : { role: 'separator', 'aria-orientation': orientation };
  return (
    <div
      {...rest}
      {...a11y}
      className={cx(s.root, className)}
      data-orientation={orientation}
      data-rank={rank}
    />
  );
}

export type SeparatorHandleProps = Omit<
  ComponentProps<'div'>,
  'children' | 'defaultValue' | 'onChange'
> & {
  /** Names what the handle resizes, such as "Resize the preview". */
  'aria-label': string;
  /** Direction of the line. A vertical line sits between two columns and moves sideways. */
  orientation?: 'horizontal' | 'vertical';
  /** Weight of the line, as on Separator. */
  rank?: SeparatorProps['rank'];
  /** The size in px of the pane the handle resizes. */
  value: number;
  /** The smallest size the pane takes. Home goes here. */
  min: number;
  /** The largest size the pane takes. End goes here. */
  max: number;
  /** How far one arrow key moves the line, in px. */
  step?: number;
  /** Where the resized pane lies: before the handle (left, or above) or after it. Moving the line away from the pane grows it. */
  pane: 'before' | 'after';
  /** Called with each new size while the line is dragged or moved with the keys, kept within min and max. */
  onValueChange: (value: number) => void;
  /** Called on a double-click, to put the pane back to its own size. */
  onReset?: () => void;
};

/** The key that moves the line toward the end of its axis (right, or down) and the one that moves it toward the start. */
const KEYS = {
  vertical: { end: 'ArrowRight', start: 'ArrowLeft' },
  horizontal: { end: 'ArrowDown', start: 'ArrowUp' },
} as const;

/**
 * A separator the user moves to resize the pane beside it: dragged with the pointer, moved a step
 * with the arrow keys, sent to the bounds with Home and End, and reset with a double-click. The
 * line is a Separator inside a wider grip.
 */
export function SeparatorHandle({
  orientation = 'vertical',
  rank = 'line',
  value,
  min,
  max,
  step = 16,
  pane,
  onValueChange,
  onReset,
  className,
  onKeyDown,
  onPointerDown,
  onPointerMove,
  onDoubleClick,
  ...rest
}: SeparatorHandleProps) {
  const drag = useRef<{ from: number; value: number } | null>(null);
  const clamp = (next: number) => Math.round(Math.min(max, Math.max(min, next)));
  const set = (next: number) => {
    const fitted = clamp(next);
    if (fitted !== value) onValueChange(fitted);
  };
  /** How much the pane grows for each px the line moves toward the end of its axis. */
  const growth = (el: HTMLElement) => {
    const flip = orientation === 'vertical' && getComputedStyle(el).direction === 'rtl' ? -1 : 1;
    return (pane === 'before' ? 1 : -1) * flip;
  };
  const along = (event: PointerEvent) =>
    orientation === 'vertical' ? event.clientX : event.clientY;

  return (
    <div
      {...rest}
      role="separator"
      aria-orientation={orientation}
      aria-valuenow={Math.round(value)}
      aria-valuemin={min}
      aria-valuemax={max}
      tabIndex={0}
      className={cx(s.handle, className)}
      data-orientation={orientation}
      onKeyDown={(event: KeyboardEvent<HTMLDivElement>) => {
        onKeyDown?.(event);
        const keys = KEYS[orientation];
        const toward = event.key === keys.end ? 1 : event.key === keys.start ? -1 : 0;
        if (toward) set(value + toward * step * growth(event.currentTarget));
        else if (event.key === 'Home') set(min);
        else if (event.key === 'End') set(max);
        else return;
        event.preventDefault();
      }}
      onPointerDown={(event) => {
        onPointerDown?.(event);
        if (event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { from: along(event), value };
      }}
      onPointerMove={(event) => {
        onPointerMove?.(event);
        const start = drag.current;
        if (!start || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
        set(start.value + (along(event) - start.from) * growth(event.currentTarget));
      }}
      onLostPointerCapture={() => {
        drag.current = null;
      }}
      onDoubleClick={(event) => {
        onDoubleClick?.(event);
        onReset?.();
      }}
    >
      <Separator orientation={orientation} rank={rank} decorative />
    </div>
  );
}

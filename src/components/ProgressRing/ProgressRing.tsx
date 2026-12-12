import type { ComponentProps } from 'react';
import { cx } from '../../cx';
import s from './ProgressRing.module.css';

export type ProgressRingProps = Omit<ComponentProps<'span'>, 'children' | 'role'> & {
  /** What is in progress, read out with the value, such as "Steps done". */
  label: string;
  /** How far along it is, from 0 to max. Leave it out for a ring that turns while the amount is not known. */
  value?: number;
  /** The value that means done. */
  max?: number;
  /** Diameter: sm is 14px, in a row of text, and md is 20px. */
  size?: 'sm' | 'md';
};

const INDETERMINATE_ARC = 28;

/** A small ring that fills clockwise from the top to show a fraction. With no value it is an arc that turns, and reduced motion holds it still. */
export function ProgressRing({
  label,
  value,
  max = 100,
  size = 'sm',
  className,
  ...rest
}: ProgressRingProps) {
  const known = value !== undefined;
  const arc = known
    ? Math.round(Math.min(Math.max(value / max, 0), 1) * 10000) / 100
    : INDETERMINATE_ARC;
  return (
    <span
      {...rest}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={known ? value : undefined}
      className={cx(s.root, className)}
      data-size={size}
      data-indeterminate={known ? undefined : ''}
    >
      <svg className={s.svg} viewBox="0 0 18 18" aria-hidden="true" focusable="false">
        <circle className={s.track} cx="9" cy="9" r="7" />
        {arc > 0 && (
          <circle
            className={s.arc}
            cx="9"
            cy="9"
            r="7"
            pathLength="100"
            strokeDasharray={`${arc} 100`}
            transform="rotate(-90 9 9)"
          />
        )}
      </svg>
    </span>
  );
}

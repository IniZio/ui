import type { ComponentProps, ReactNode } from 'react';
import { cx } from '../../cx';
import { Icon } from '../Icon';
import s from './Stat.module.css';

export type StatDelta = {
  /** The change, such as +12% or 3 fewer. */
  text: ReactNode;
  /** Which way the number moved. The arrow shows it, so it reads without colour. */
  direction: 'up' | 'down';
  /** Whether the move is good or bad news. The caller decides: a falling failure rate is good. */
  tone?: 'good' | 'bad' | 'neutral';
};

export type StatProps = Omit<ComponentProps<'div'>, 'children'> & {
  /** What the number counts. */
  label: ReactNode;
  /** The figure. Set tabular, so columns of stats line up. */
  value: ReactNode;
  /** A unit or a short note beside the value, in muted text. */
  unit?: ReactNode;
  /** How the figure changed. */
  delta?: StatDelta;
  /** Draws its own sheet. Leave it off to place the stat inside a Panel or another sheet. */
  sheet?: boolean;
};

/** A label over a big number, with an optional unit and change. It draws no box unless asked. */
export function Stat({ label, value, unit, delta, sheet = false, className, ...rest }: StatProps) {
  return (
    <div {...rest} className={cx(s.root, className)} data-sheet={sheet ? '' : undefined}>
      <p className={s.label}>{label}</p>
      <p className={s.figure}>
        <span className={s.value}>{value}</span>
        {unit ? <span className={s.unit}>{unit}</span> : null}
        {delta ? (
          <span
            className={s.delta}
            data-direction={delta.direction}
            data-tone={delta.tone ?? 'neutral'}
          >
            <Icon name={delta.direction === 'up' ? 'arrow-up' : 'arrow-down'} />
            {delta.text}
          </span>
        ) : null}
      </p>
    </div>
  );
}

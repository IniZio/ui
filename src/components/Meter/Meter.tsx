import type { HTMLAttributes } from 'react';
import { cx } from '../../cx';
import s from './Meter.module.css';

export type MeterTone = 'default' | 'ok' | 'warn' | 'bad';

/** A meter always has a name, from a label or from the element that already shows one. */
type Name =
  { label: string; 'aria-labelledby'?: never } | { label?: never; 'aria-labelledby': string };

type Text = {
  /** Shows the value as text beside the bar, in tabular numerals. */
  showValue?: boolean;
  /** Stretches the bar to the width of its parent, with any value text at the end. By default the bar is 36px, for a table cell or a row. */
  fill?: boolean;
};

/** A reading within a range, such as coverage. It always has a value. */
type Measurement = Text & {
  kind: 'measure';
  value: number;
  /** Bottom of the range. Defaults to 0. */
  min?: number;
  /** Top of the range. Defaults to 100. */
  max?: number;
  tone?: MeterTone;
  /** The value in your words, such as "82% covered". Defaults to the percentage of the range. */
  valueText?: string;
};

/** Progress of a task with a known size: done of total. It starts at 0. */
type Progress = Text & {
  kind: 'progress';
  value: number;
  max: number;
  min?: never;
  tone?: MeterTone;
  /** Defaults to "3 of 12" style text. */
  valueText?: string;
};

/** Progress of a task whose size is not known. It has no number, so it needs words. */
type Unknown = Text & {
  kind: 'progress';
  value?: undefined;
  max?: never;
  min?: never;
  tone?: never;
  /** What is happening, such as "Working". */
  valueText: string;
};

export type MeterProps = Omit<
  HTMLAttributes<HTMLElement>,
  'children' | 'aria-label' | 'aria-labelledby' | 'aria-valuetext'
> &
  Name &
  (Measurement | Progress | Unknown);

type Reading = { value: number; min: number; max: number };

/** Clamps a value into its range. A range that is not finite or not ascending is a bug in the caller. */
function readingOf(value: number, min: number, max: number): Reading {
  if (![value, min, max].every(Number.isFinite) || max <= min) {
    throw new RangeError(
      `Meter needs finite numbers and a max above min, got value ${value}, min ${min}, max ${max}`,
    );
  }
  return { value: Math.min(Math.max(value, min), max), min, max };
}

const percent = ({ value, min, max }: Reading) =>
  `${Math.round(((value - min) / (max - min)) * 100)}%`;

/** The numbers to draw, or null for progress of unknown size. A measurement always has them. */
function measured(
  kind: MeterProps['kind'],
  value: number | undefined,
  min = 0,
  max?: number,
): Reading | null {
  if (kind === 'progress' && value === undefined) return null;
  return readingOf(value ?? Number.NaN, min, max ?? (kind === 'measure' ? 100 : Number.NaN));
}

/** A thin track with a solid fill, drawn by the browser's own meter or progress element. */
export function Meter({
  kind,
  value,
  min,
  max,
  tone = 'default',
  valueText,
  showValue = false,
  fill = false,
  label,
  className,
  ...rest
}: MeterProps) {
  const reading = measured(kind, value, min, max);
  const derived =
    reading === null
      ? undefined
      : kind === 'measure'
        ? percent(reading)
        : `${reading.value} of ${reading.max}`;
  const text = valueText ?? derived;
  const bar = {
    ...rest,
    className: s.bar,
    'data-tone': tone,
    'aria-label': label,
    'aria-valuetext': text,
  };
  return (
    <span className={cx(s.root, className)} data-fill={fill ? '' : undefined}>
      {kind === 'measure' && reading ? (
        <meter {...bar} value={reading.value} min={reading.min} max={reading.max} />
      ) : (
        <progress {...bar} value={reading?.value} max={reading?.max} />
      )}
      {showValue && text !== undefined && (
        <span className={s.value} aria-hidden="true">
          {text}
        </span>
      )}
    </span>
  );
}

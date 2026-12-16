import type { ComponentProps } from 'react';
import { cx } from '../../cx';
import s from './Stamp.module.css';

export type StampProps = ComponentProps<'span'> & {
  /** neutral is a hairline ring. signal is filled with the accent, to mark what is new. The shape never changes. */
  tone?: 'neutral' | 'signal';
  /** sm is 16px high, for use inside a button or chip. */
  size?: 'md' | 'sm';
};

/** A version marker such as "v7": mono, tabular numerals with a slashed zero. */
export function Stamp({ tone = 'neutral', size = 'md', className, ...rest }: StampProps) {
  return (
    <span
      {...rest}
      className={cx(s.root, className)}
      data-tone={tone}
      data-size={size === 'md' ? undefined : size}
    />
  );
}

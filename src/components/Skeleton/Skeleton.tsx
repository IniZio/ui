import type { ComponentProps } from 'react';
import { cx } from '../../cx';
import s from './Skeleton.module.css';

export type SkeletonProps = Omit<ComponentProps<'div'>, 'children'> & {
  /** What is loading: a line of text, a control, or a round avatar. */
  variant?: 'text' | 'control' | 'circle';
  /** Diameter of a circle, matching Avatar. Other kinds ignore it. */
  size?: 'sm' | 'md' | 'lg';
  /** How much of the line a text placeholder fills. Other kinds ignore it. */
  length?: 'full' | 'long' | 'short';
};

/** A placeholder with the size of what it stands in for. Set aria-busy on the region that loads. */
export function Skeleton({
  variant = 'text',
  size = 'md',
  length = 'full',
  className,
  ...rest
}: SkeletonProps) {
  return (
    <div
      {...rest}
      className={cx(s.root, className)}
      aria-hidden="true"
      data-variant={variant}
      data-size={size}
      data-length={length}
    />
  );
}

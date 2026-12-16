import type { ComponentProps } from 'react';
import { Icon } from '../Icon';
import { cx } from '../../cx';
import s from './Select.module.css';

export type SelectProps = Omit<ComponentProps<'select'>, 'size'> & {
  /** Control height. */
  size?: 'sm' | 'md';
  /** Quiet has no border and no fill: the value as text with the chevron, a wash on hover and the focus ring on focus. */
  variant?: 'default' | 'quiet';
  /** Sets the value in the mono face, for identifiers such as a repository name. */
  mono?: boolean;
  /** Marks the value as wrong with a boundary in the error colour. */
  invalid?: boolean;
};

/** A native select shaped like an input, with a chevron-down glyph. className goes to the wrapper, other props to the select. The browser draws the list. */
export function Select({
  size = 'md',
  invalid = false,
  variant = 'default',
  mono = false,
  children,
  className,
  ...rest
}: SelectProps) {
  return (
    <span className={cx(s.root, className)}>
      <select
        {...rest}
        className={s.control}
        data-size={size}
        data-variant={variant === 'default' ? undefined : variant}
        data-mono={mono ? '' : undefined}
        data-invalid={invalid ? '' : undefined}
        aria-invalid={invalid ? true : undefined}
      >
        {children}
      </select>
      <span className={s.glyph}>
        <Icon name="chevron-down" />
      </span>
    </span>
  );
}

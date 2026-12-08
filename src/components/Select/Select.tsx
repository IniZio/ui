import type { ComponentProps } from 'react';
import { Icon } from '../Icon';
import s from './Select.module.css';

export type SelectProps = Omit<ComponentProps<'select'>, 'size'> & {
  /** Control height. */
  size?: 'sm' | 'md';
  /** Marks the value as wrong with a boundary in the error colour. */
  invalid?: boolean;
};

/** A native select shaped like an input, with a chevron-up-down glyph. The browser draws the list. */
export function Select({ size = 'md', invalid = false, children, ...rest }: SelectProps) {
  return (
    <span className={s.root}>
      <select
        {...rest}
        className={s.control}
        data-size={size}
        data-invalid={invalid ? '' : undefined}
        aria-invalid={invalid ? true : undefined}
      >
        {children}
      </select>
      <span className={s.glyph}>
        <Icon name="chevron-up-down" />
      </span>
    </span>
  );
}

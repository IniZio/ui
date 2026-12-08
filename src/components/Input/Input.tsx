import type { ComponentProps } from 'react';
import s from './Input.module.css';

export type InputProps = Omit<ComponentProps<'input'>, 'size'> & {
  /** Control height, 28px at md and 26px at sm. */
  size?: 'sm' | 'md';
  /** Marks the value as wrong: a `--os-bad` boundary. Field adds the message. */
  invalid?: boolean;
};

/** Single-line text entry. Renders a native input with data-size and, when invalid, aria-invalid. */
export function Input({ size = 'md', invalid = false, ...rest }: InputProps) {
  return (
    <input
      {...rest}
      className={s.root}
      data-size={size}
      data-invalid={invalid ? '' : undefined}
      aria-invalid={invalid ? true : rest['aria-invalid']}
    />
  );
}

import type { ComponentProps } from 'react';
import s from './Button.module.css';

export type ButtonProps = ComponentProps<'button'> & {
  /** Visual weight of the button. */
  variant?: 'default' | 'quiet' | 'primary' | 'danger' | 'destructive';
  /** Control height. */
  size?: 'sm' | 'md';
};

/** Triggers an action. Renders a native button with data-variant and data-size. */
export function Button({
  variant = 'default',
  size = 'md',
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button {...rest} type={type} className={s.root} data-variant={variant} data-size={size} />
  );
}

import type { ComponentProps } from 'react';
import { cx } from '../../cx';
import { Icon } from '../Icon/Icon';
import s from './Button.module.css';

export type ButtonProps = ComponentProps<'button'> & {
  /** Visual weight of the button. */
  variant?: 'default' | 'quiet' | 'primary' | 'danger' | 'destructive';
  /** Control height. */
  size?: 'sm' | 'md';
  /** An action is running. Shows a turning glyph, ignores presses, and keeps focus on the button. */
  busy?: boolean;
};

/**
 * Triggers an action. Renders a native button with data-variant and data-size.
 * Busy sets aria-busy and aria-disabled, not disabled, so a person who pressed it keeps focus.
 */
export function Button({
  variant = 'default',
  size = 'md',
  type = 'button',
  busy = false,
  className,
  onClick,
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      {...rest}
      type={type}
      className={cx(s.root, className)}
      data-variant={variant}
      data-size={size}
      aria-busy={busy ? true : undefined}
      aria-disabled={busy ? true : rest['aria-disabled']}
      onClick={busy ? (event) => event.preventDefault() : onClick}
    >
      {busy ? <Icon name="status-run" /> : null}
      {children}
    </button>
  );
}

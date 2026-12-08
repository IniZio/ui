import type { ComponentProps } from 'react';
import { cx } from '../../cx';
import s from './Kbd.module.css';

export type KbdProps = ComponentProps<'kbd'> & {
  /** auto draws a hairline box, and drops it inside a menu. plain never draws one. */
  variant?: 'auto' | 'plain';
};

/** One key of a keyboard shortcut. Mono text, boxed only when it stands alone. */
export function Kbd({ variant = 'auto', className, ...rest }: KbdProps) {
  return <kbd {...rest} className={cx(s.root, className)} data-variant={variant} />;
}

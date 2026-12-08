import type { ComponentProps } from 'react';
import s from './Kbd.module.css';

export type KbdProps = ComponentProps<'kbd'> & {
  /** auto draws a hairline box, and drops it inside a menu. plain never draws one. */
  variant?: 'auto' | 'plain';
};

/** One key of a keyboard shortcut. Mono text, boxed only when it stands alone. */
export function Kbd({ variant = 'auto', ...rest }: KbdProps) {
  return <kbd {...rest} className={s.root} data-variant={variant} />;
}

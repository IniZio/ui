import type { ComponentProps } from 'react';
import { cx } from '../../cx';
import s from './VisuallyHidden.module.css';

export type VisuallyHiddenProps = ComponentProps<'span'>;

/** Text for assistive technology that takes no room on screen, such as the name of an icon-only column head. */
export function VisuallyHidden({ className, ...rest }: VisuallyHiddenProps) {
  return <span {...rest} className={cx(s.root, className)} />;
}

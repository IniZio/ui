import type { ComponentProps, ReactNode } from 'react';
import { cx } from '../../cx';
import { Icon } from '../Icon';
import s from './SaveBar.module.css';

export type SaveBarProps = Omit<ComponentProps<'div'>, 'children' | 'aria-label'> & {
  /** Accessible name of the region. */
  label?: string;
  /** What is pending, such as "Unsaved changes". */
  message: ReactNode;
  /** The buttons that settle it, such as Discard and Save changes. */
  actions: ReactNode;
};

/** A bar that floats over the bottom of a form while it has unsaved changes: the message at the start, the buttons at the end. */
export function SaveBar({
  label = 'Unsaved changes',
  message,
  actions,
  className,
  ...rest
}: SaveBarProps) {
  return (
    <div {...rest} role="region" aria-label={label} className={cx(s.root, className)}>
      <span className={s.message}>
        <Icon name="circle-alert" />
        {message}
      </span>
      <div className={s.actions}>{actions}</div>
    </div>
  );
}

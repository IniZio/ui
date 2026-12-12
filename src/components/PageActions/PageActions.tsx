import type { ComponentProps, ReactNode } from 'react';
import { cx } from '../../cx';
import s from './PageActions.module.css';

export type PageActionsProps = Omit<ComponentProps<'div'>, 'aria-label' | 'children'> & {
  /** Accessible name of the group. */
  label?: string;
  /** The page's primary actions, such as Re-run and Cancel. Buttons with their text. */
  children: ReactNode;
};

/**
 * The page's primary actions. Put it in the header bar's end slot. From 640px wide the buttons sit in the
 * header; below it they dock to the bottom edge as a bar, share its width equally and clear the safe area.
 * The toast stack and a save bar sit above that bar.
 */
export function PageActions({ label = 'Page actions', className, ...rest }: PageActionsProps) {
  return <div {...rest} role="group" aria-label={label} className={cx(s.root, className)} />;
}

import type { ComponentProps } from 'react';
import { cx } from '../../cx';
import s from './Conversation.module.css';

export type ConversationProps = Omit<ComponentProps<'div'>, 'role'> & {
  /** Names the log for assistive technology, such as the task it belongs to. */
  'aria-label': string;
};

/** The scrolling column of an agent conversation. It stacks its parts 10px apart and scrolls on its own when its parent gives it a height. */
export function Conversation({ className, ...rest }: ConversationProps) {
  return <div {...rest} role="log" className={cx(s.root, className)} />;
}

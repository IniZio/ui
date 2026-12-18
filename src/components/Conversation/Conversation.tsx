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

export type ConversationMessageProps = ComponentProps<'div'> & {
  /** person is a box at the end side with the accent tint. agent is unboxed text. */
  from: 'person' | 'agent';
};

/** One message in a Conversation. Inline code inside it is set in mono. */
export function ConversationMessage({ from, className, ...rest }: ConversationMessageProps) {
  return <div {...rest} className={cx(s.message, className)} data-from={from} />;
}

import { cloneElement, isValidElement, type ComponentProps, type ReactNode } from 'react';
import { cx } from '../../cx';
import s from './ConversationNotice.module.css';

export type ConversationNoticeProps = Omit<ComponentProps<'div'>, 'title'> & {
  /** plain reports a state such as a wait. bad reports a failure, in the bad colour, and is announced as an alert. */
  tone?: 'plain' | 'bad';
  /** A glyph before the title, centred on its first line. Without it the content takes the whole width. */
  mark?: ReactNode;
  /** What the notice says. It wraps as text. */
  title: ReactNode;
  /** A link or button after the title, such as Retry. An element gets the action's class. */
  action?: ReactNode;
  /** What the machine reported, such as an error code or a log line, in mono across the card. */
  detail?: ReactNode;
  /** A paragraph the part renders under the title, in the same column. */
  text?: ReactNode;
  /** Your own content after the text, in the same column. The part sets no margin or gap on it. */
  children?: ReactNode;
};

/** The package renders the action, so it carries the package class and the package look. */
const actionOf = (action: ReactNode) =>
  isValidElement<{ className?: string }>(action)
    ? cloneElement(action, { className: cx(s.link, action.props.className) })
    : action;

/** A quiet card in a Conversation that reports a state. A bad notice is announced as an alert. */
export function ConversationNotice({
  tone = 'plain',
  mark,
  title,
  action,
  detail,
  text,
  role,
  children,
  className,
  ...rest
}: ConversationNoticeProps) {
  return (
    <div
      {...rest}
      role={role ?? (tone === 'bad' ? 'alert' : 'status')}
      className={cx(s.root, className)}
      data-tone={tone}
      data-mark={mark ? '' : undefined}
    >
      {mark ? <span className={s.mark}>{mark}</span> : null}
      <div className={s.head}>
        <span className={s.title}>{title}</span>
        {action ? <span className={s.action}>{actionOf(action)}</span> : null}
      </div>
      {text ? <p className={s.text}>{text}</p> : null}
      {children ? <div className={s.body}>{children}</div> : null}
      {detail ? <pre className={s.detail}>{detail}</pre> : null}
    </div>
  );
}

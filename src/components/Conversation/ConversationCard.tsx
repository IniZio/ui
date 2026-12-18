import { createElement, useId, type ComponentProps, type ReactNode } from 'react';
import { cx } from '../../cx';
import s from './ConversationCard.module.css';

export type ConversationCardProps = Omit<ComponentProps<'section'>, 'title'> & {
  /** A glyph or small picture at the start of the head. It is muted, and takes the attention colour under tone attention. */
  mark?: ReactNode;
  /** neutral is a plain card. attention marks one that waits for the person's answer. */
  tone?: 'neutral' | 'attention';
  /** The head line, such as the kind of request. It names the card when there is no title. */
  label: ReactNode;
  /** When it was asked, at the end of the head in mono. */
  time?: ReactNode;
  /** The question, as a heading. It names the card for assistive technology. */
  title?: ReactNode;
  /** The heading level of the title, so the page's outline stays right. */
  headingLevel?: 2 | 3 | 4;
  /** One or two sentences under the title, at most 64 characters wide. */
  text?: ReactNode;
  /** A small muted line under the text, such as who asked. */
  meta?: ReactNode;
  /** Your own content between the meta and the actions, placed as it is. */
  children?: ReactNode;
  /** The controls that answer, in a row that wraps. A text input placed directly in it grows. */
  actions?: ReactNode;
};

/** A raised card in a Conversation where an agent asks a person something. Empty slots render nothing. */
export function ConversationCard({
  mark,
  tone = 'neutral',
  label,
  time,
  title,
  headingLevel = 3,
  text,
  meta,
  actions,
  children,
  className,
  ...rest
}: ConversationCardProps) {
  const id = useId();
  return (
    <section
      aria-labelledby={title ? `${id}-title` : `${id}-label`}
      {...rest}
      className={cx(s.root, className)}
      data-tone={tone}
    >
      <div className={s.head}>
        {mark ? <span className={s.mark}>{mark}</span> : null}
        <span className={s.label} id={`${id}-label`}>
          {label}
        </span>
        {time ? <span className={s.time}>{time}</span> : null}
      </div>
      {title
        ? createElement(`h${headingLevel}`, { className: s.title, id: `${id}-title` }, title)
        : null}
      {text ? <p className={s.text}>{text}</p> : null}
      {meta ? <p className={s.meta}>{meta}</p> : null}
      {children}
      {actions ? <div className={s.actions}>{actions}</div> : null}
    </section>
  );
}

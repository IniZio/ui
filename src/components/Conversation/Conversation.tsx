import { Children, isValidElement } from 'react';
import type { ComponentProps, ReactNode } from 'react';
import { cx } from '../../cx';
import type { GlyphName } from '../../icons/glyphs';
import { Icon } from '../Icon';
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
  /** The name of who typed the message, shown above it when someone other than the reader did. It sits at the same side as the message, on one line that ends in an ellipsis when the column is narrower. */
  author?: ReactNode;
  /** Style rendered markdown inside: paragraphs 8px apart, lists with markers, a code block that scrolls sideways, links, headings at the body size and quotes. Without it, elements inside keep the host's own styles. */
  prose?: boolean;
};

/** One message in a Conversation. Inline code is set in mono. Long unbroken strings wrap. An author renders a name as a sibling just before the message. */
export function ConversationMessage({
  from,
  prose = false,
  author,
  className,
  ...rest
}: ConversationMessageProps) {
  return (
    <>
      {author ? <small className={s.author}>{author}</small> : null}
      <div
        {...rest}
        className={cx(s.message, className)}
        data-from={from}
        data-prose={prose ? '' : undefined}
      />
    </>
  );
}

export type ConversationActivityStatus = 'running' | 'failed';

export type ConversationActivityProps = Omit<ComponentProps<'details'>, 'open' | 'label'> & {
  /** The text of the folded line. It stays on one line and ends in an ellipsis when the column is narrower. A string or number label also sets the span's title to the full text. For a label with elements, set the title on the element, as plain HTML does on the span. */
  label: ReactNode;
  /** The leading glyph. A status replaces it. */
  glyph: GlyphName;
  /** running swaps the glyph for the running status glyph. failed swaps it for the bad one and sets the label in the body text colour. */
  status?: ConversationActivityStatus;
  /** Whether the lines show at first. The reader opens and closes it from then on. */
  defaultOpen?: boolean;
  /** Folds a stretch of the conversation. The children are then items such as messages and other activities, in a column with a start border, and each keeps its own style. */
  nested?: boolean;
  /** The detail lines, as list items, where a ConversationStep is a line of a plan. For a nested activity, the items. */
  children?: ReactNode;
};

const STATUS_GLYPH = { running: 'status-run', failed: 'status-bad' } as const;

/** The label as plain text for a hover title, or nothing when it holds an element. */
function labelTitle(label: ReactNode) {
  const parts = Children.toArray(label);
  return parts.some(isValidElement) ? undefined : parts.join('') || undefined;
}

/** One folded line of what the agent did, which opens to its detail lines. */
export function ConversationActivity({
  label,
  glyph,
  status,
  defaultOpen = false,
  nested = false,
  children,
  className,
  ...rest
}: ConversationActivityProps) {
  return (
    <details
      {...rest}
      className={cx(s.activity, className)}
      data-status={status}
      data-nested={nested ? '' : undefined}
      open={defaultOpen || undefined}
    >
      <summary className={s.activitySummary}>
        <Icon name={status ? STATUS_GLYPH[status] : glyph} />
        <span title={labelTitle(label)}>{label}</span>
        <Icon name="chevron-right" />
      </summary>
      {nested ? (
        <div className={s.activityLines}>{children}</div>
      ) : (
        <ul className={s.activityLines}>{children}</ul>
      )}
    </details>
  );
}

export type ConversationStepState = 'done' | 'now' | 'next';

export type ConversationStepProps = ComponentProps<'li'> & {
  /** done is checked, now is the step in hand in the body text colour, next is still to come. */
  state: ConversationStepState;
};

const STEP_GLYPH = {
  done: 'circle-check',
  now: 'circle-dot',
  next: 'circle-dashed',
} as const;

/** A line of a plan, placed in a ConversationActivity. */
export function ConversationStep({ state, className, children, ...rest }: ConversationStepProps) {
  return (
    <li {...rest} className={cx(s.step, className)} data-state={state}>
      <Icon name={STEP_GLYPH[state]} />
      <span>{children}</span>
    </li>
  );
}

export type ConversationStatusProps = ComponentProps<'p'> & {
  /** A small picture before the text, such as a spinner or an avatar. */
  lead?: ReactNode;
};

/** The one status line under the items of a Conversation. */
export function ConversationStatus({
  lead,
  className,
  children,
  ...rest
}: ConversationStatusProps) {
  return (
    <p {...rest} className={cx(s.status, className)}>
      {lead ? <span className={s.statusLead}>{lead}</span> : null}
      <span>{children}</span>
    </p>
  );
}

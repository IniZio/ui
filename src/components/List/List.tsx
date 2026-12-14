import type { AriaAttributes, ComponentProps, HTMLAttributes, ReactNode } from 'react';
import { cx } from '../../cx';
import type { Dataset } from '../../dataset';
import { StatusDot } from '../StatusDot';
import s from './List.module.css';

export type ListProps = ComponentProps<'div'>;

export type ListItemProps = Omit<HTMLAttributes<HTMLElement>, 'title' | 'children' | 'onClick'> & {
  /** What leads the row: a Status mark, an Avatar or an icon. */
  leading?: ReactNode;
  /** The name of the row, in weight 550. One line; a long one is cut with an ellipsis. */
  title: ReactNode;
  /** Muted text after the title. In a row it takes the free width and is cut; in a stacked item it sits under the title and wraps. */
  summary?: ReactNode;
  /** The end of the row: a time, a count or a Badge. */
  meta?: ReactNode;
  /** row keeps one line. stacked puts the summary under the title, for comments. inbox is a 44px row of a title over a one-line preview, with the status mark and the time in fixed columns. step is a row of a framed list of steps: the mark, a code, the title, the meta and a trailing avatar, split by hairlines; below 640px wide the title wraps and the meta moves under it. */
  layout?: 'row' | 'stacked' | 'inbox' | 'step';
  /** A step row only: a short reference before the title, such as a step number, in a 68px column. Below 640px wide it is left out. */
  code?: ReactNode;
  /** A step row only: what ends the row after the meta, such as an Avatar. */
  trailing?: ReactNode;
  /** An inbox row only: a mark between the text and the time, such as a Status glyph. It has a 20px column so marks line up. */
  status?: ReactNode;
  /** An inbox row only: marks the row unread. A dot sits in the margin before it and the title takes the strong weight. */
  unread?: boolean;
  /** IconButtons for the row, such as Archive and Snooze. They sit over the time and show on hover and focus, and always under a coarse pointer. They are siblings of the row, so each is its own tab stop. */
  actions?: ReactNode;
  /** Makes the whole row a link. */
  href?: string;
  /** Where a link opens. */
  target?: string;
  /** The relationship of a link to its target. */
  rel?: string;
  /** Makes the whole row a button. Ignored when href is set. */
  onClick?: ComponentProps<'button'>['onClick'];
  /** Marks the row that is open, such as the current version or the message the detail shows. Renders aria-current on the row ("page" for a link to the page the person is on, true otherwise) and the soft selection fill. A row given aria-selected takes the same fill. */
  current?: boolean | 'page' | 'step' | 'location';
};

type Attributes = HTMLAttributes<HTMLElement> & Dataset;

const ariaCurrentOf = (current: ListItemProps['current']): AriaAttributes['aria-current'] =>
  current === true ? 'true' : current || undefined;

/** data-* attributes and event handlers go to the item, so a hook or a handler covers the row and its actions. data-state names the row's own state, so it stays on the row. */
const forItem = (name: string) =>
  name !== 'data-state' && (name.startsWith('data-') || /^on[A-Z]/.test(name));

function split(props: Attributes) {
  const entries = Object.entries(props);
  return {
    item: Object.fromEntries(entries.filter(([name]) => forItem(name))),
    row: Object.fromEntries(entries.filter(([name]) => !forItem(name))),
  };
}

/** Rows on one sheet, split by hairlines. Each row is at least 40px high. */
export function List({ className, ...rest }: ListProps) {
  return <div {...rest} role="list" className={cx(s.root, className)} />;
}

/** One row of a List. It is static, a link when it has an href, or a button when it has onClick. className, data-* attributes (but data-state) and event handlers go to the item, other props to the row. */
export function ListItem({
  leading,
  title,
  summary,
  meta,
  status,
  code,
  trailing,
  unread = false,
  actions,
  layout = 'row',
  href,
  target,
  rel,
  onClick,
  current,
  className,
  ...rest
}: ListItemProps) {
  const parts = (
    <>
      {leading ? <span className={s.leading}>{leading}</span> : null}
      {code ? <span className={s.code}>{code}</span> : null}
      <span className={s.title}>{title}</span>
      {summary ? <span className={s.summary}>{summary}</span> : null}
      {status ? <span className={s.status}>{status}</span> : null}
      {meta ? <span className={s.meta}>{meta}</span> : null}
      {trailing ? <span className={s.trailing}>{trailing}</span> : null}
    </>
  );
  const props = split(rest);
  const row = {
    ...props.row,
    className: s.row,
    'data-layout': layout,
    'aria-current': ariaCurrentOf(current),
  };
  return (
    <div
      {...props.item}
      role="listitem"
      className={cx(s.item, className)}
      data-layout={layout}
      data-unread={unread ? '' : undefined}
      data-actions={actions ? '' : undefined}
    >
      {unread ? <StatusDot tone="unread" className={s.unread} /> : null}
      <Row row={row} href={href} target={target} rel={rel} onClick={onClick}>
        {parts}
      </Row>
      {actions ? <span className={s.actions}>{actions}</span> : null}
    </div>
  );
}

type RowProps = Pick<ListItemProps, 'href' | 'target' | 'rel' | 'onClick'> & {
  row: HTMLAttributes<HTMLElement> & { 'data-layout': string };
  children: ReactNode;
};

function Row({ row, href, target, rel, onClick, children }: RowProps) {
  if (href !== undefined) {
    return (
      <a {...row} href={href} target={target} rel={rel}>
        {children}
      </a>
    );
  }
  if (onClick) {
    return (
      <button {...row} type="button" onClick={onClick}>
        {children}
      </button>
    );
  }
  return <div {...row}>{children}</div>;
}

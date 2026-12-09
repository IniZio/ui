import type { ComponentProps, HTMLAttributes, ReactNode } from 'react';
import { cx } from '../../cx';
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
  /** row keeps one line. stacked puts the summary under the title, for comments. */
  layout?: 'row' | 'stacked';
  /** Makes the whole row a link. */
  href?: string;
  /** Where a link opens. */
  target?: string;
  /** The relationship of a link to its target. */
  rel?: string;
  /** Makes the whole row a button. Ignored when href is set. */
  onClick?: ComponentProps<'button'>['onClick'];
};

/** Rows on one sheet, split by hairlines. Each row is at least 40px high. */
export function List({ className, ...rest }: ListProps) {
  return <div {...rest} role="list" className={cx(s.root, className)} />;
}

/** One row of a List. It is static, a link when it has an href, or a button when it has onClick. className goes to the item, other props to the row. */
export function ListItem({
  leading,
  title,
  summary,
  meta,
  layout = 'row',
  href,
  target,
  rel,
  onClick,
  className,
  ...rest
}: ListItemProps) {
  const parts = (
    <>
      {leading ? <span className={s.leading}>{leading}</span> : null}
      <span className={s.title}>{title}</span>
      {summary ? <span className={s.summary}>{summary}</span> : null}
      {meta ? <span className={s.meta}>{meta}</span> : null}
    </>
  );
  const row = { ...rest, className: s.row, 'data-layout': layout };
  return (
    <div role="listitem" className={cx(s.item, className)}>
      {href !== undefined ? (
        <a {...row} href={href} target={target} rel={rel}>
          {parts}
        </a>
      ) : onClick ? (
        <button {...row} type="button" onClick={onClick}>
          {parts}
        </button>
      ) : (
        <div {...row}>{parts}</div>
      )}
    </div>
  );
}

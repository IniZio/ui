import type { ComponentProps, CSSProperties, ReactNode } from 'react';
import { cx } from '../../cx';
import s from './ListDetail.module.css';

export type ListDetailProps = Omit<ComponentProps<'div'>, 'children'> & {
  /** The list column: the product's own list, such as a List of rows. It scrolls on its own, with a hairline at its end. The part adds no padding, gap or row rules. Not rendered when empty is set. */
  list?: ReactNode;
  /** What heads the detail when an item is open, after the back control: a title, buttons. Laid out in a 40px bar. */
  head?: ReactNode;
  /** The body of the detail when an item is open. It is the only part of the detail that scrolls. */
  children?: ReactNode;
  /** What is pinned under the body when an item is open, such as a reply box or the actions. Leave it out for no bar: the body then runs to the bottom. */
  foot?: ReactNode;
  /** The control that goes back to the list, such as a quiet Button or a link. It shows in the head below 900px wide only, and the part gives it no look of its own. */
  back?: ReactNode;
  /** What the detail shows when nothing is open, or when the list is empty, in place of the head, body and foot. */
  placeholder?: ReactNode;
  /** An item is chosen. From 900px wide the detail shows its head and body beside the list. Below 900px the view is one column: the detail with its back control when open, else the list. */
  open?: boolean;
  /** There is nothing to list, such as an empty inbox. The list column is not rendered and the detail shows the placeholder at full width, at every width. */
  empty?: boolean;
  /** The list column's width in px. The default is 380px. */
  listWidth?: number;
  /** Names the list column for assistive technology. */
  listLabel?: string;
  /** Names the detail for assistive technology. */
  detailLabel?: string;
};

/**
 * A list column with the chosen item's detail beside it, in the height of the parent. Each column scrolls
 * on its own and the page does not. The detail is a size container, so its content can use container
 * queries. Below 900px wide the two become one column: the detail with a back control when an item is
 * open, else the list at full width. The part draws no rows and no detail content.
 */
export function ListDetail({
  list,
  head,
  children,
  foot,
  back,
  placeholder,
  open = false,
  empty = false,
  listWidth,
  listLabel,
  detailLabel,
  className,
  style,
  ...rest
}: ListDetailProps) {
  const chosen = open && !empty;
  return (
    <div
      {...rest}
      style={withListWidth(style, listWidth)}
      className={cx(s.root, className)}
      data-open={open ? '' : undefined}
      data-empty={empty ? '' : undefined}
    >
      {empty ? null : (
        <section className={s.list} aria-label={listLabel}>
          {list}
        </section>
      )}
      <section className={s.detail} aria-label={detailLabel}>
        {chosen ? (
          <>
            <div className={s.head}>
              {back ? <div className={s.back}>{back}</div> : null}
              {head}
            </div>
            <div className={s.body} tabIndex={0}>
              {children}
            </div>
            {foot ? <div className={s.foot}>{foot}</div> : null}
          </>
        ) : (
          <div className={s.placeholder}>{placeholder}</div>
        )}
      </section>
    </div>
  );
}

/** The style with the list column's width as --os-list-detail-list, or as it is for the layout's own 380px. */
const withListWidth = (style: CSSProperties | undefined, width: number | undefined) =>
  width === undefined ? style : { ...style, ['--os-list-detail-list' as string]: `${width}px` };

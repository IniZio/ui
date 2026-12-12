import { useId, type ComponentProps, type ReactNode } from 'react';
import { cx } from '../../cx';
import type { Dataset } from '../../dataset';
import { Icon } from '../Icon';
import { Menu } from '../Menu';
import s from './PropertyList.module.css';

export type PropertyListProps = ComponentProps<'dl'>;

/** A description list of Property rows: a muted label on the left and its value on the right. */
export function PropertyList({ className, ...rest }: PropertyListProps) {
  return <dl {...rest} className={cx(s.root, className)} />;
}

export type PropertyProps = Omit<ComponentProps<'div'>, 'children' | 'title'> & {
  /** What the property is called, such as Status. */
  label: ReactNode;
  /** The value: text, or a glyph and text. */
  children: ReactNode;
  /** MenuItem elements. The value becomes a quiet button that opens them, with a caret that shows on hover and focus. */
  menu?: ReactNode;
  /** Props for the value button when there is a menu, such as a data attribute. */
  triggerProps?: Omit<ComponentProps<'button'>, 'children' | 'type'> & Dataset;
};

/** One row of a PropertyList. The value is plain, or a button that opens a menu to change it. */
export function Property({
  label,
  children,
  menu,
  triggerProps,
  className,
  ...rest
}: PropertyProps) {
  const termId = useId();
  return (
    <div {...rest} className={cx(s.row, className)} data-kind={menu ? 'button' : 'plain'}>
      <dt className={s.term} id={termId}>
        {label}
      </dt>
      <dd className={s.value}>
        {menu ? (
          <Menu
            trigger={
              <button
                type="button"
                aria-describedby={termId}
                {...triggerProps}
                className={cx(s.trigger, triggerProps?.className)}
              >
                {children}
                <span className={s.caret}>
                  <Icon name="chevron-down" />
                </span>
              </button>
            }
          >
            {menu}
          </Menu>
        ) : (
          children
        )}
      </dd>
    </div>
  );
}

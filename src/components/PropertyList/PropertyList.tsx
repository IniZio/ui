import { Children, isValidElement, useId, type ComponentProps, type ReactNode } from 'react';
import { cx } from '../../cx';
import type { Dataset } from '../../dataset';
import { Icon } from '../Icon';
import { Menu } from '../Menu';
import s from './PropertyList.module.css';

export type PropertyListProps = ComponentProps<'dl'> & {
  /** The label column's width in px, for a list whose longest label needs more than 72px, such as Published by. Every row shares it. Plain HTML: --os-property-list-label on the list. */
  labelWidth?: number;
};

/** A description list of Property rows: a muted label on the left and its value on the right. */
export function PropertyList({ labelWidth, style, className, ...rest }: PropertyListProps) {
  return (
    <dl
      {...rest}
      style={
        labelWidth === undefined
          ? style
          : { ...style, ['--os-property-list-label' as string]: `${labelWidth}px` }
      }
      className={cx(s.root, className)}
    />
  );
}

export type PropertyProps = Omit<ComponentProps<'div'>, 'children' | 'title'> & {
  /** What the property is called, such as Status. */
  label: ReactNode;
  /** The value: text, or a glyph and text. */
  children: ReactNode;
  /** The most lines a plain value takes. Longer text is cut with an ellipsis, and the whole text stays reachable. A value with a menu ignores it. Plain HTML: data-lines on the row, and a title on the value for the whole text. */
  lines?: 1 | 2;
  /** MenuItem elements. The value becomes a quiet button that opens them, with a caret that shows on hover and focus. */
  menu?: ReactNode;
  /** Props for the value button when there is a menu, such as a data attribute. */
  triggerProps?: Omit<ComponentProps<'button'>, 'children' | 'type'> & Dataset;
};

/** The value as plain text for a hover title, or nothing when it holds an element. */
function valueTitle(value: ReactNode) {
  const parts = Children.toArray(value);
  return parts.some(isValidElement) ? undefined : parts.join('') || undefined;
}

/** One row of a PropertyList. The value is plain, or a button that opens a menu to change it. */
export function Property({
  label,
  children,
  menu,
  lines,
  triggerProps,
  className,
  ...rest
}: PropertyProps) {
  const cut = menu ? undefined : lines;
  const termId = useId();
  return (
    <div
      {...rest}
      className={cx(s.row, className)}
      data-kind={menu ? 'button' : 'plain'}
      data-lines={cut}
    >
      <dt className={s.term} id={termId}>
        {label}
      </dt>
      <dd className={s.value} title={cut && valueTitle(children)}>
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

import type { ComponentProps, ReactNode, Ref } from 'react';
import { cx } from '../../cx';
import s from './PageHead.module.css';

export type PageHeadProps = Omit<ComponentProps<'div'>, 'title' | 'children'> & {
  /** The page title. One per page. */
  title: ReactNode;
  /** Reaches the h1, so a router can move focus to it after navigation. The h1 takes focus from code, not from the Tab key. */
  titleRef?: Ref<HTMLHeadingElement>;
  /** Muted line that shares the title's baseline. */
  subtitle?: ReactNode;
  /** Buttons for the page, set as a toolbar at the right edge. */
  actions?: ReactNode;
};

/** The 28px page title with its subtitle on one baseline and the page actions on the right. */
export function PageHead({
  title,
  titleRef,
  subtitle,
  actions,
  className,
  ...rest
}: PageHeadProps) {
  return (
    <div {...rest} className={cx(s.root, className)}>
      <h1 ref={titleRef} tabIndex={-1} className={s.title}>
        {title}
      </h1>
      {subtitle && <p className={s.subtitle}>{subtitle}</p>}
      {actions && (
        <div className={s.actions} data-toolbar="">
          {actions}
        </div>
      )}
    </div>
  );
}

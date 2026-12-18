import type { ComponentProps, ReactNode } from 'react';
import { cx } from '../../cx';
import s from './Page.module.css';

export type PageProps = Omit<ComponentProps<'div'>, 'children'> & {
  /** How wide the column is. narrow is 640px, for a prompt or a form. default is 960px. wide fills its container. */
  width?: 'narrow' | 'default' | 'wide';
  /** No padding above the content, so a table with sticky heads starts right under the title bar. The sides and the bottom keep the page padding, at every width. */
  flush?: boolean;
  /** Actions at the end of a bar that sticks to the bottom of the window, such as Cancel and Save. */
  foot?: ReactNode;
  /** Content at the start of the same bar, such as a destructive action. */
  footStart?: ReactNode;
  /** The page content. It is laid out as one column with a 20px gap. */
  children: ReactNode;
};

/** The content column inside the main region: a width, one padding, and an optional bar for form actions that sticks to the bottom. */
export function Page({
  width = 'default',
  flush = false,
  foot,
  footStart,
  children,
  className,
  ...rest
}: PageProps) {
  return (
    <div
      {...rest}
      className={cx(s.root, className)}
      data-width={width}
      data-flush={flush ? '' : undefined}
    >
      <div className={s.body}>{children}</div>
      {foot || footStart ? (
        <div className={s.foot}>
          <div className={s.footStart}>{footStart}</div>
          <div className={s.footEnd} data-toolbar="">
            {foot}
          </div>
        </div>
      ) : null}
    </div>
  );
}

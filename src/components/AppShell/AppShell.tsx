import type { ComponentProps, ReactNode } from 'react';
import { cx } from '../../cx';
import s from './AppShell.module.css';

export type AppShellProps = Omit<ComponentProps<'div'>, 'children'> & {
  /** The top bar across the full width, usually a TopBar. Leave it out for a frame that is only a sidebar and a main region. */
  topBar?: ReactNode;
  /** Navigation at the start edge under the top bar, usually a Sidebar. Leave it out for a page with no sidebar. */
  sidebar?: ReactNode;
  /** The page. It scrolls on its own, and the top bar and sidebar stay put. */
  children: ReactNode;
};

/** The application frame: a top bar and a sidebar on the canvas, and a main region that scrolls on its own. */
export function AppShell({ topBar, sidebar, children, className, ...rest }: AppShellProps) {
  return (
    <div {...rest} className={cx(s.root, className)} data-sidebar={sidebar ? '' : undefined}>
      {topBar ? <div className={s.top}>{topBar}</div> : null}
      <div className={s.body}>
        {sidebar ? <div className={s.side}>{sidebar}</div> : null}
        <main className={s.main}>{children}</main>
      </div>
    </div>
  );
}

import type { ComponentProps, ReactNode } from 'react';
import { cx } from '../../cx';
import { Tabs, TabsList, TabsTab } from '../Tabs';
import s from './SplitView.module.css';

export type SplitViewProps = Omit<ComponentProps<'div'>, 'children'> & {
  /** What heads the main column, such as a PageHead. On a phone it stays above the tabs. */
  head?: ReactNode;
  /** The main column: the page's own content. */
  main: ReactNode;
  /** The side pane, such as a Panel of properties. It sticks under the header bar as the page scrolls. */
  side: ReactNode;
  /** The name of the main column's tab on a phone. */
  mainLabel?: string;
  /** The name of the side pane, and of its tab on a phone. */
  sideLabel: string;
  /** Names the row of tabs on a phone for assistive technology. */
  tabsLabel?: string;
};

/**
 * A page with a main column and a side pane. From 1024px wide the pane is 260px, with a full-height
 * hairline between the two; from 640px it narrows to 240px. Below 640px the two become segmented tabs
 * under the head, the main column first.
 */
export function SplitView({
  head,
  main,
  side,
  mainLabel = 'Overview',
  sideLabel,
  tabsLabel = 'Page sections',
  className,
  ...rest
}: SplitViewProps) {
  return (
    <div {...rest} className={cx(s.root, className)}>
      <div className={s.main}>
        {head ? <div className={s.head}>{head}</div> : null}
        <Tabs variant="segmented" defaultValue="main" className={s.tabs}>
          <TabsList label={tabsLabel}>
            <TabsTab value="main">{mainLabel}</TabsTab>
            <TabsTab value="side">{sideLabel}</TabsTab>
          </TabsList>
        </Tabs>
        <div className={s.body}>{main}</div>
      </div>
      <aside className={s.side} aria-label={sideLabel}>
        {side}
      </aside>
    </div>
  );
}

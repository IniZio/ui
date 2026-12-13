import { useId, useState, type ComponentProps, type ReactNode } from 'react';
import { cx } from '../../cx';
import { Icon } from '../Icon';
import { Tabs, TabsList, TabsTab } from '../Tabs';
import s from './SplitView.module.css';

export type SplitViewProps = Omit<ComponentProps<'div'>, 'children'> & {
  /** What heads the main column, such as a PageHead. On a phone it stays above the tabs. */
  head?: ReactNode;
  /** Chips or a short line that stand in for the side pane on a phone, such as the status and priority. They show under the head, below 640px wide only. */
  summary?: ReactNode;
  /** The main column: the page's own content. */
  main: ReactNode;
  /** The side pane, such as a Panel of properties. It sticks under the header bar as the page scrolls. */
  side: ReactNode;
  /** What the side pane becomes below 640px wide: a second tab beside the main column, or a block under the head that a button opens and closes, shut at first. */
  phone?: 'tabs' | 'collapse';
  /** The name of the main column's tab on a phone. */
  mainLabel?: string;
  /** The name of the side pane, of its tab on a phone, and of the button that opens its block. */
  sideLabel: string;
  /** Names the row of tabs on a phone for assistive technology. */
  tabsLabel?: string;
};

/**
 * A page with a main column and a side pane. From 1024px wide the pane is 260px, with a full-height
 * hairline between the two; from 640px it narrows to 240px. Below 640px the two become segmented tabs
 * under the head, the main column first, or with phone="collapse" the pane becomes a block that
 * opens under the head and the summary.
 */
export function SplitView({
  head,
  summary,
  main,
  side,
  phone = 'tabs',
  mainLabel = 'Overview',
  sideLabel,
  tabsLabel = 'Page sections',
  className,
  ...rest
}: SplitViewProps) {
  const [open, setOpen] = useState(false);
  const blockId = useId();
  const collapse = phone === 'collapse';
  return (
    <div {...rest} className={cx(s.root, className)} data-phone={collapse ? 'collapse' : undefined}>
      <div className={s.main}>
        {head ? <div className={s.head}>{head}</div> : null}
        {summary ? <div className={s.summary}>{summary}</div> : null}
        {collapse ? null : (
          <Tabs variant="segmented" defaultValue="main" className={s.tabs}>
            <TabsList label={tabsLabel}>
              <TabsTab value="main">{mainLabel}</TabsTab>
              <TabsTab value="side">{sideLabel}</TabsTab>
            </TabsList>
          </Tabs>
        )}
        <div className={s.body}>{main}</div>
      </div>
      <aside className={s.side} aria-label={sideLabel}>
        {collapse ? (
          <>
            <button
              type="button"
              className={s.toggle}
              aria-expanded={open}
              aria-controls={blockId}
              onClick={() => setOpen(!open)}
            >
              <span>{sideLabel}</span>
              <Icon name="chevron-down" />
            </button>
            <div className={s.block} id={blockId}>
              {side}
            </div>
          </>
        ) : (
          side
        )}
      </aside>
    </div>
  );
}

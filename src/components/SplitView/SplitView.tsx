import {
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { cx } from '../../cx';
import { Icon } from '../Icon';
import { SeparatorHandle } from '../Separator';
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
  /** The main region is full-bleed: no 720px column, no padding, and its one child, such as an iframe or a canvas, stretches to the region. The view takes the height of its parent and the side pane scrolls on its own. */
  fill?: boolean;
  /** The hairline becomes a handle that resizes the side pane: dragged, moved with the arrow keys, sent to its bounds with Home and End, and reset with a double-click. Hidden below 640px wide, where the pane is a tab. */
  resizable?: boolean;
  /** The side pane's width in px, for a controlled view. null is the layout's own width: 260px, or 240px from 640 to 1023px wide. */
  sideWidth?: number | null;
  /** The width the pane starts at, uncontrolled, and the one a double-click puts back. null is the layout's own width. */
  defaultSideWidth?: number | null;
  /** Called with each width the handle asks for, and with defaultSideWidth on a double-click. */
  onSideWidthChange?: (width: number | null) => void;
  /** The narrowest the handle makes the pane, in px. */
  minSideWidth?: number;
  /** The widest the handle makes the pane, in px. */
  maxSideWidth?: number;
  /** Names the handle for assistive technology. Defaults to "Resize" and the side label. */
  resizeLabel?: string;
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
  fill = false,
  resizable = false,
  sideWidth,
  defaultSideWidth = null,
  onSideWidthChange,
  minSideWidth = 200,
  maxSideWidth = 480,
  resizeLabel,
  className,
  style,
  ...rest
}: SplitViewProps) {
  const [open, setOpen] = useState(false);
  const [ownWidth, setOwnWidth] = useState(defaultSideWidth);
  const width = sideWidth === undefined ? ownWidth : sideWidth;
  const setWidth = (next: number | null) => {
    if (sideWidth === undefined) setOwnWidth(next);
    onSideWidthChange?.(next);
  };
  const laidOut = useLaidOutWidth(resizable);
  const blockId = useId();
  const sideId = useId();
  const collapse = phone === 'collapse';
  const sized: CSSProperties | undefined =
    width === null ? style : { ...style, ['--os-split-view-side' as string]: `${width}px` };
  return (
    <div
      {...rest}
      style={sized}
      className={cx(s.root, className)}
      data-phone={collapse ? 'collapse' : undefined}
      data-fill={fill ? '' : undefined}
      data-resizable={resizable ? '' : undefined}
    >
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
      {resizable ? (
        <SeparatorHandle
          className={s.handle}
          aria-label={resizeLabel ?? `Resize ${sideLabel}`}
          aria-controls={sideId}
          value={width ?? laidOut.width}
          min={minSideWidth}
          max={maxSideWidth}
          pane="after"
          onValueChange={setWidth}
          onReset={() => setWidth(defaultSideWidth)}
        />
      ) : null}
      <aside className={s.side} aria-label={sideLabel} id={sideId} ref={laidOut.ref}>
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

/** The width the side pane is laid out at, read back from the page, for the handle's value while the view uses the layout's own width. */
function useLaidOutWidth(watch: boolean) {
  const ref = useRef<HTMLElement>(null);
  const [width, setWidth] = useState(260);
  useEffect(() => {
    const el = ref.current;
    if (!watch || !el) return;
    const observer = new ResizeObserver(() =>
      setWidth(Math.round(el.getBoundingClientRect().width)),
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [watch]);
  return { ref, width };
}

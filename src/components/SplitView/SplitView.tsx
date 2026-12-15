import {
  useId,
  useLayoutEffect,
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
  /** The side pane, such as a Panel of properties. It sticks under the header bar as the page scrolls. Leave it out, or pass null, for the main region alone at full width: the pane opens and closes beside the same main region, which stays mounted, so its focus and state survive. */
  side?: ReactNode;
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
 * opens under the head and the summary. From 640px wide, with a Stage in the main region, the pane lifts: it
 * casts a soft shadow onto the Stage in place of the hairline.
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
  const [width, setWidth] = useSideWidth(sideWidth, defaultSideWidth, onSideWidthChange);
  const paned = shows(side);
  const collapse = phone === 'collapse';
  return (
    <div
      {...rest}
      style={withSideWidth(style, width)}
      className={cx(s.root, className)}
      data-phone={collapse ? 'collapse' : undefined}
      data-fill={fill ? '' : undefined}
      data-resizable={resizable ? '' : undefined}
    >
      <div className={s.main}>
        {head ? <div className={s.head}>{head}</div> : null}
        {summary ? <div className={s.summary}>{summary}</div> : null}
        {paned && !collapse ? (
          <Tabs variant="segmented" defaultValue="main" className={s.tabs}>
            <TabsList label={tabsLabel}>
              <TabsTab value="main">{mainLabel}</TabsTab>
              <TabsTab value="side">{sideLabel}</TabsTab>
            </TabsList>
          </Tabs>
        ) : null}
        <div className={s.body}>{main}</div>
      </div>
      {paned ? (
        <SidePane
          label={sideLabel}
          collapse={collapse}
          handle={
            resizable
              ? {
                  label: resizeLabel,
                  width,
                  min: minSideWidth,
                  max: maxSideWidth,
                  onChange: setWidth,
                  onReset: () => setWidth(defaultSideWidth),
                }
              : undefined
          }
        >
          {side}
        </SidePane>
      ) : null}
    </div>
  );
}

/** The pane's width, the caller's when it controls the view, and the setter the handle calls. */
function useSideWidth(
  controlled: number | null | undefined,
  initial: number | null,
  onChange: ((width: number | null) => void) | undefined,
) {
  const [own, setOwn] = useState(initial);
  const set = (next: number | null) => {
    if (controlled === undefined) setOwn(next);
    onChange?.(next);
  };
  return [controlled === undefined ? own : controlled, set] as const;
}

/** The style with the pane's width as --os-split-view-side, or as it is for the layout's own width. */
const withSideWidth = (style: CSSProperties | undefined, width: number | null) =>
  width === null ? style : { ...style, ['--os-split-view-side' as string]: `${width}px` };

/** Whether a side was given: a node React renders, not undefined, null or false. */
const shows = (side: ReactNode) => side !== undefined && side !== null && side !== false;

type PaneHandle = {
  /** Defaults to "Resize" and the pane's label. */
  label: string | undefined;
  /** The width the view sets, or null for the layout's own. */
  width: number | null;
  min: number;
  max: number;
  onChange: (width: number | null) => void;
  onReset: () => void;
};

/** The side pane and, when the view is resizable, the handle on its edge. It comes and goes after the main column, so the column stays mounted. */
function SidePane({
  label,
  collapse,
  handle,
  children,
}: {
  label: string;
  collapse: boolean;
  handle: PaneHandle | undefined;
  children: ReactNode;
}) {
  const laidOut = useLaidOutWidth(handle !== undefined && handle.width === null);
  const sideId = useId();
  return (
    <>
      {handle ? (
        <SeparatorHandle
          className={s.handle}
          aria-label={handle.label ?? `Resize ${label}`}
          aria-controls={sideId}
          value={handle.width ?? laidOut.width}
          min={handle.min}
          max={handle.max}
          pane="after"
          onValueChange={handle.onChange}
          onReset={handle.onReset}
        />
      ) : null}
      <aside className={s.side} aria-label={label} id={sideId} ref={laidOut.ref}>
        {collapse ? <CollapsedPane label={label}>{children}</CollapsedPane> : children}
      </aside>
    </>
  );
}

/** The pane's content behind a button that opens and closes it on a phone, shut at first. */
function CollapsedPane({ label, children }: { label: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const blockId = useId();
  return (
    <>
      <button
        type="button"
        className={s.toggle}
        aria-expanded={open}
        aria-controls={blockId}
        onClick={() => setOpen(!open)}
      >
        <span>{label}</span>
        <Icon name="chevron-down" />
      </button>
      <div className={s.block} id={blockId}>
        {children}
      </div>
    </>
  );
}

/** The width the side pane is laid out at, read back from the page, for the handle's value while the view uses the layout's own width. It is read in the commit that hands the pane back to the layout, so the handle never names the width it had before. */
function useLaidOutWidth(watch: boolean) {
  const ref = useRef<HTMLElement>(null);
  const [width, setWidth] = useState(260);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!watch || !el) return;
    const measure = () => setWidth(Math.round(el.getBoundingClientRect().width));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [watch]);
  return { ref, width };
}

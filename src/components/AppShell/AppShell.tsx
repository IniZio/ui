import {
  createContext,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentProps,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { tabbables, wrapTab } from '../../behaviour/dialog';
import { cx } from '../../cx';
import { useInstant } from '../../motion';
import { DRAWER, useMedia } from '../../narrow';
import type { GlyphName } from '../Icon';
import { IconButton, type IconButtonProps } from '../IconButton';
import s from './AppShell.module.css';

/** What the frame tells its toggle and its sidebar about the drawer. */
type Drawer = {
  /** The id of the sidebar region, which the toggle names with aria-controls. */
  side: string;
  /** The window is under 1024px wide, so the sidebar is a drawer. */
  drawer: boolean;
  open: boolean;
  toggle: () => void;
};

const DrawerContext = createContext<Drawer | null>(null);

/** Whether the sidebar is out as a drawer, so it shows its full form whatever the width. */
export const useDrawerOpen = () => useContext(DrawerContext)?.open ?? false;

export type AppShellProps = Omit<ComponentProps<'div'>, 'children'> & {
  /** The top bar across the full width, usually a TopBar. Leave it out for a frame that is only a sidebar and a main region. */
  topBar?: ReactNode;
  /** Navigation at the start edge under the top bar, usually a Sidebar. Leave it out for a page with no sidebar. Below 1024px wide an AppShellToggle opens it as a drawer. */
  sidebar?: ReactNode;
  /** The page. It scrolls on its own, and the top bar and sidebar stay put. */
  children: ReactNode;
  /** The main region neither scrolls nor keeps a scrollbar gutter, and its one child fills the pane, as an iframe viewer does. The child scrolls itself. */
  fill?: boolean;
};

/**
 * The application frame: a top bar and a sidebar on the canvas, and a main region that scrolls on its own.
 * Below 1024px wide the sidebar is a drawer: off the canvas on a phone, the rail on a tablet. An
 * AppShellToggle opens it over a scrim; Tab stays in it, and Escape, a tap on the scrim or a link
 * closes it and puts focus back on the toggle.
 */
export function AppShell({
  topBar,
  sidebar,
  children,
  fill = false,
  className,
  onClick,
  onKeyDown,
  ...rest
}: AppShellProps) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const side = useRef<HTMLDivElement>(null);
  const refocus = useRef(false);
  const drawer = useMedia(DRAWER);
  const [wanted, setWanted] = useState(false);
  const [wasDrawer, setWasDrawer] = useState(drawer);
  if (wasDrawer !== drawer) {
    setWasDrawer(drawer);
    if (!drawer) setWanted(false);
  }
  const open = drawer && wanted && Boolean(sidebar);
  const instant = useInstant(open);

  useEffect(() => {
    if (open) {
      const region = side.current;
      if (!region) return;
      (region.querySelector<HTMLElement>('[aria-current="page"]') ?? tabbables(region)[0])?.focus();
    } else if (refocus.current) {
      refocus.current = false;
      root.current?.querySelector<HTMLElement>(`[aria-controls="${CSS.escape(id)}"]`)?.focus();
    }
  }, [open, id]);

  const close = () => {
    refocus.current = true;
    setWanted(false);
  };
  const click = (event: MouseEvent<HTMLDivElement>) => {
    onClick?.(event);
    const target = event.target;
    if (!open || !(target instanceof Element) || !root.current?.contains(target)) return;
    if (!side.current?.contains(target) || target.closest('a[href]')) close();
  };
  const keydown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    const region = side.current;
    if (!open || !region || !(event.target instanceof Node) || !region.contains(event.target)) {
      return;
    }
    if (event.key !== 'Escape') return wrapTab(event.nativeEvent, region);
    if (event.defaultPrevented) return;
    event.preventDefault();
    close();
  };

  return (
    <DrawerContext.Provider value={{ side: id, drawer, open, toggle: () => setWanted(!wanted) }}>
      <div
        {...rest}
        ref={root}
        className={cx(s.root, className)}
        data-sidebar={sidebar ? '' : undefined}
        data-fill={fill ? '' : undefined}
        data-drawer={open ? '' : undefined}
        data-instant={instant ? '' : undefined}
        onClick={click}
        onKeyDown={keydown}
      >
        {topBar ? (
          <div className={s.top} inert={open}>
            {topBar}
          </div>
        ) : null}
        <div className={s.body}>
          {sidebar ? (
            <div ref={side} id={id} className={s.side}>
              {sidebar}
            </div>
          ) : null}
          <main className={s.main} inert={open}>
            {children}
          </main>
        </div>
      </div>
    </DrawerContext.Provider>
  );
}

export type AppShellToggleProps = Omit<IconButtonProps, 'icon' | 'label'> & {
  /** Accessible name and tooltip. */
  label?: string;
  /** Which glyph to draw. */
  icon?: GlyphName;
};

/**
 * The sidebar toggle for the header bar of an AppShell. Below 1024px wide it opens the sidebar as a
 * drawer and states whether the drawer is open. Wider, it does what onClick does, such as folding the
 * sidebar to its rail, and keeps aria-pressed.
 */
export function AppShellToggle({
  label = 'Toggle sidebar',
  icon = 'panel-left',
  onClick,
  'aria-pressed': pressed,
  ...rest
}: AppShellToggleProps) {
  const shell = useContext(DrawerContext);
  const drawer = shell?.drawer ?? false;
  return (
    <IconButton
      {...rest}
      label={label}
      icon={icon}
      aria-controls={shell?.side}
      aria-expanded={drawer ? shell?.open : undefined}
      aria-pressed={drawer ? undefined : pressed}
      onClick={(event) => (drawer ? shell?.toggle() : onClick?.(event))}
    />
  );
}

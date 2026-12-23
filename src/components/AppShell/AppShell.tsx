import {
  createContext,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { slideDrawerOut, stopDrawerExit } from '../../behaviour/app-shell';
import { tabbables, wrapTab } from '../../behaviour/dialog';
import { cx } from '../../cx';
import { useInstant, useMoves, type MovesProps } from '../../motion';
import { DRAWER, NARROW, useMedia } from '../../narrow';
import type { GlyphName } from '../Icon';
import { IconButton, type IconButtonProps } from '../IconButton';
import s from './AppShell.module.css';

/** What the frame tells its toggle, its sidebar and the controls inside it about the navigation. */
type Nav = {
  /** The id of the sidebar region, which the toggle names with aria-controls. */
  side: string;
  /** The window is under 1024px wide, so the sidebar is a drawer. */
  drawer: boolean;
  /** At 1024px and wider the sidebar is unfolded from the rail; narrower the drawer is open. */
  navOpen: boolean;
  setNavOpen: (open: boolean) => void;
  /** What the sidebar is on a phone: the drawer, or the bottom bar. */
  phoneNav: 'drawer' | 'bar';
  /** Notes a pointer press on the toggle, so the sidebar's next change moves. */
  press: MovesProps['onPointerDownCapture'];
};

const NavContext = createContext<Nav | null>(null);

/** The frame's navigation state, or null outside an AppShell. The Sidebar reads it to fold to the rail. */
export const useShellNav = () => useContext(NavContext);

/** Whether the sidebar is out as a drawer, so it shows its full form whatever the width. */
export const useDrawerOpen = () => {
  const nav = useContext(NavContext);
  return Boolean(nav?.drawer && nav.navOpen);
};

export type AppShellNav = Pick<Nav, 'navOpen' | 'setNavOpen'>;

/** The navigation state of the AppShell around a control: at 1024px and wider whether the sidebar is unfolded from the rail, narrower whether the drawer is open. */
export function useAppShell(): AppShellNav {
  const nav = useContext(NavContext);
  if (!nav) throw new Error('useAppShell is for a control inside an AppShell.');
  return { navOpen: nav.navOpen, setNavOpen: nav.setNavOpen };
}

/**
 * Why the navigation state changed. "width" is the window crossing 1024px. "press" is everything the
 * person does: the toggle, a control calling useAppShell, Escape, the scrim and a link in the drawer.
 */
export type AppShellNavChange = { reason: 'press' | 'width' };

const PRESS: AppShellNavChange = { reason: 'press' };
const WIDTH: AppShellNavChange = { reason: 'width' };

/**
 * The navigation state, held by the caller or by the shell. Crossing 1024px shows the new width's
 * default (unfolded when wider, the drawer closed when narrower) and asks the caller with reason
 * "width"; for a held state, the value held on the next render is the answer, changed or not. The ask
 * and the answer happen before paint, so a narrowed window never flashes the drawer open.
 */
function useNavState(
  drawer: boolean,
  held: boolean | undefined,
  defaultNavOpen: boolean | undefined,
  onNavOpenChange: AppShellProps['onNavOpenChange'],
) {
  const [own, setOwn] = useState(defaultNavOpen ?? !drawer);
  const [wasDrawer, setWasDrawer] = useState(drawer);
  const [asking, setAsking] = useState(false);
  if (wasDrawer !== drawer) {
    setWasDrawer(drawer);
    setOwn(!drawer);
    setAsking(held !== undefined);
  }
  const navOpen = asking ? !drawer : (held ?? own);
  const seen = useRef({ drawer, navOpen });
  useLayoutEffect(() => {
    const was = seen.current;
    seen.current = { drawer, navOpen };
    if (was.drawer === drawer) return;
    if (asking) setAsking(false);
    if (asking || was.navOpen !== navOpen) onNavOpenChange?.(navOpen, WIDTH);
  });
  const setNavOpen = (next: boolean) => {
    if (held === undefined) setOwn(next);
    onNavOpenChange?.(next, PRESS);
  };
  return [navOpen, setNavOpen] as const;
}

/** The item the person is on, as os.js finds it: one marked current, or a tree's selected row, which is its tab stop. */
const CURRENT =
  '[aria-current]:not([aria-current="false"]), [role="treeitem"][aria-selected="true"]';

/** Focuses the current item in the opened drawer, scrolled into view, or else its first item. */
function focusCurrent(side: HTMLElement) {
  const current = [...side.querySelectorAll<HTMLElement>(CURRENT)].find((el) =>
    el.checkVisibility(),
  );
  (current ?? tabbables(side)[0])?.focus();
}

export type AppShellProps = Omit<ComponentProps<'div'>, 'children'> & {
  /** The top bar across the full width, usually a TopBar. Leave it out for a frame that is only a sidebar and a main region. */
  topBar?: ReactNode;
  /** Navigation at the start edge under the top bar, usually a Sidebar. Leave it out for a page with no sidebar. Below 1024px wide an AppShellToggle opens it as a drawer. */
  sidebar?: ReactNode;
  /** The page. It scrolls on its own, and the top bar and sidebar stay put. */
  children: ReactNode;
  /** The main region neither scrolls nor keeps a scrollbar gutter, and its one child fills the pane, as an iframe viewer does. The child scrolls itself. */
  fill?: boolean;
  /** What the sidebar is below 640px wide. "drawer" is the drawer the toggle opens. "bar" is a bottom tab bar made of the Sidebar's first group: up to 5 links, each its glyph alone with the label as its name, the current one marked as in the rail, an unread count as a numbered badge, in 44px targets over the safe-area inset. The other groups, the head and the foot are not shown on a phone, so put the destinations to reach there in the first group. The pane keeps room under its last row. Defaults to "drawer". */
  phoneNav?: 'drawer' | 'bar';
  /** Whether the navigation is open, when the caller holds the state: at 1024px and wider the sidebar is unfolded from the rail, narrower the drawer is open. Pair it with onNavOpenChange. When the window crosses 1024px the shell shows that width's default (unfolded when wider, closed when narrower) and calls onNavOpenChange with reason "width"; the navOpen held on the next render is the answer, whether or not it changed. Answer within the call, so the answer lands before paint. */
  navOpen?: boolean;
  /** Whether the navigation is open at first, when the AppShell holds the state. Defaults to unfolded at 1024px and wider and closed narrower. */
  defaultNavOpen?: boolean;
  /** Called with the next state and why. Reason "press": the toggle, a control calling useAppShell, Escape, the scrim or a link in the drawer. Reason "width": the window crossed 1024px, and the state is that width's default. To keep a remembered fold, store navOpen from a "press" at 1024px and wider, and answer a "width" call at 1024px and wider with the stored fold. */
  onNavOpenChange?: (open: boolean, change: AppShellNavChange) => void;
};

/**
 * The application frame: a top bar and a sidebar on the canvas, and a main region that scrolls on its own.
 * One navigation state drives the sidebar: at 1024px and wider it folds the sidebar to the rail, and
 * below 1024px wide, where the sidebar is a drawer (off the canvas on a phone, the rail on a tablet),
 * it opens the drawer over a scrim. With phoneNav="bar" the sidebar is a bottom tab bar on a phone and no drawer opens there. An AppShellToggle, a control calling useAppShell or the navOpen
 * prop sets it. In the drawer Tab stays put, and Escape, a tap on the scrim or a link closes it and
 * puts focus back on the toggle.
 */
export function AppShell({
  topBar,
  sidebar,
  children,
  fill = false,
  phoneNav = 'drawer',
  navOpen: held,
  defaultNavOpen,
  onNavOpenChange,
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
  const [navOpen, setNavOpen] = useNavState(drawer, held, defaultNavOpen, onNavOpenChange);
  const narrow = useMedia(NARROW);
  const bar = phoneNav === 'bar' && narrow;
  const open = drawer && navOpen && Boolean(sidebar) && !bar;
  const instant = useInstant(open);
  const moves = useMoves(navOpen);

  // A pointer close slides the drawer out from where its open form was, before the closed form paints.
  const wasOpen = useRef(open);
  useLayoutEffect(() => {
    const was = wasOpen.current;
    wasOpen.current = open;
    if (!root.current || !side.current) return;
    if (open || instant || !drawer) stopDrawerExit(root.current);
    else if (was) slideDrawerOut(root.current, side.current);
  }, [open, instant, drawer]);

  useEffect(() => {
    if (open) {
      if (side.current) focusCurrent(side.current);
    } else if (refocus.current) {
      refocus.current = false;
      root.current?.querySelector<HTMLElement>(`[aria-controls="${CSS.escape(id)}"]`)?.focus();
    }
  }, [open, id]);

  const close = () => {
    refocus.current = true;
    setNavOpen(false);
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
    <NavContext.Provider
      value={{ side: id, drawer, navOpen, setNavOpen, phoneNav, press: moves.onPointerDownCapture }}
    >
      <div
        {...rest}
        ref={root}
        className={cx(s.root, className)}
        data-sidebar={sidebar ? '' : undefined}
        data-fill={fill ? '' : undefined}
        data-phone-nav={phoneNav === 'bar' ? 'bar' : undefined}
        data-drawer={open ? '' : undefined}
        data-instant={instant ? '' : undefined}
        data-moves={moves['data-moves']}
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
    </NavContext.Provider>
  );
}

export type AppShellToggleProps = Omit<IconButtonProps, 'icon' | 'label' | 'aria-pressed'> & {
  /** Accessible name and tooltip. */
  label?: string;
  /** Which glyph to draw. */
  icon?: GlyphName;
};

/**
 * The sidebar toggle for the header bar of an AppShell. It flips the shell's navigation state: at
 * 1024px and wider it folds the sidebar to the rail and back, and is pressed while the sidebar is
 * unfolded; narrower it opens the sidebar as a drawer and states whether the drawer is open. With
 * phoneNav="bar" there is no drawer on a phone, so the toggle is not shown there. An
 * onClick that calls preventDefault keeps the state as it is.
 */
export function AppShellToggle({
  label = 'Toggle sidebar',
  icon = 'panel-left',
  onClick,
  onPointerDownCapture,
  ...rest
}: AppShellToggleProps) {
  const nav = useContext(NavContext);
  const drawer = nav?.drawer ?? false;
  return (
    <IconButton
      {...rest}
      label={label}
      icon={icon}
      data-nav-toggle=""
      aria-controls={nav?.side}
      aria-expanded={drawer ? nav?.navOpen : undefined}
      aria-pressed={drawer ? undefined : nav?.navOpen}
      onPointerDownCapture={(event) => {
        onPointerDownCapture?.(event);
        nav?.press(event);
      }}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) nav?.setNavOpen(!nav.navOpen);
      }}
    />
  );
}

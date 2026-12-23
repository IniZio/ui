import {
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentProps,
  type DragEvent,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
} from 'react';
import { flushSync } from 'react-dom';
import { fold } from '../../behaviour/fold';
import { rowDrop, type SidebarDrop } from '../../behaviour/sidebar-drop';
import { sidebarKeys } from '../../behaviour/sidebar-keys';
import { cx } from '../../cx';
import { TABLET, useMedia } from '../../narrow';
import { useShellNav } from '../AppShell/AppShell';
import { Avatar } from '../Avatar';
import { Icon, type GlyphName } from '../Icon';
import { IconButton } from '../IconButton';
import { ContextMenu, Menu } from '../Menu';
import { Skeleton } from '../Skeleton';
import { StatusDot, type StatusDotTone } from '../StatusDot';
import { Tooltip } from '../Tooltip/Tooltip';
import { VisuallyHidden } from '../VisuallyHidden';
import s from './Sidebar.module.css';

type DataAttributes = { [attribute: `data-${string}`]: string | undefined };

/** A status mark in place of a link's glyph, for a pinned run or project. */
export type SidebarDot = {
  /** The hue of the dot. */
  tone: Exclude<StatusDotTone, 'unread'>;
  /** What the hue means, such as "Failed". The dot is a colour, so it always needs this. */
  label: string;
};

type LinkBase = Omit<ComponentProps<'a'>, 'children' | 'aria-current' | 'onClick'> & {
  /** With no href the row is a button that does what this does, such as opening the AppShell's navigation. It looks the same as a link and takes aria-expanded and aria-controls. */
  onClick?: (event: MouseEvent<HTMLElement>) => void;
  /** Link text. */
  label: string;
  /** Marks the page the person is on. Renders aria-current="page". */
  current?: boolean;
  /** A glyph before the label. In the rail it is all the link shows, so a link there needs a glyph or a dot. */
  icon?: GlyphName;
  /** A status dot before the label, in place of the glyph. */
  dot?: SidebarDot;
  /** A number at the end of the row, such as the runs in a list. Plain numerals, muted. */
  count?: number | string;
  /** The count is unread items. It is drawn as a filled accent badge, and in the rail as a dot, or as a numbered badge when the Sidebar sets railCount to "number". */
  unread?: boolean;
  /** MenuItem, MenuSeparator and MenuSubmenu elements for this link. The row shows a "more" icon button at its end on hover and on keyboard focus within the row, in place of the count, and a right-click, a long press, Shift+F10 or the ContextMenu key on the row opens the same items. The rail has no more button; its context menu still works. */
  menu?: ReactNode;
  /** The accessible name of the more button. Defaults to "Actions for" and the label. */
  menuLabel?: string;
  /** Lets the link take what is dragged over it, such as rows dragged onto a folder. While a drag it accepts is over the row, the row shows the drop ring. Held over a closed branch for 600ms, the drag opens it. */
  drop?: SidebarDrop;
} & DataAttributes;

/** How the links of a branch stand while they are not all here, such as folders fetched when it is first opened. A branch is loading or has failed, never both, and a failure comes with the way to retry it. */
export type SidebarPending =
  | {
      state: 'loading';
      /** What assistive technology hears while the links load. Defaults to "Loading". */
      label?: string;
    }
  | {
      state: 'failed';
      /** What went wrong, in a few words that fit one or two lines of the row, such as "Couldn't load folders". */
      message: string;
      /** The name of the retry button. Defaults to "Retry". */
      retryLabel?: string;
      /** Called when the retry button is pressed. */
      onRetry: () => void;
    };

/** A link. With links of its own, such as a project's folders, it is a branch: a chevron button at the start of its row, where a group heading's chevron is, shows and hides them without following the link, and each level indents so a child's glyph sits under its parent's label. The rail shows the top level only. */
export type SidebarLink =
  | (LinkBase & { links?: undefined })
  | (LinkBase & {
      /** Links under this one, in order. They may hold links of their own. An empty list keeps the chevron. */
      links: SidebarLink[];
      /** How links that are still to come stand. Loading shows one placeholder row under the open branch and marks the list busy. Failed shows the message and a retry button. Links already given stay above it. */
      pending?: SidebarPending;
      /** A muted line under the open branch when it has no links and is not pending, such as "No folders". Without it an open branch with no links shows nothing. */
      empty?: string;
      /** The accessible name of the chevron. Defaults to "Links under" and the label. Its state is aria-expanded, so the name says no state. */
      toggleLabel?: string;
      /** Whether the links are shown, when the caller holds the state. Pair it with onExpandedChange. */
      expanded?: boolean;
      /** Whether the links are shown at first, when the Sidebar holds the state. Defaults to true when a link under it is current. */
      defaultExpanded?: boolean;
      /** Called with the next state when the chevron is pressed. */
      onExpandedChange?: (expanded: boolean) => void;
    });

/** Whether the link or one under it is the current page. */
const holdsCurrent = (link: SidebarLink): boolean =>
  Boolean(link.current) || (link.links?.some(holdsCurrent) ?? false);

type GroupBase = {
  /** Links in the group, in order. */
  links: SidebarLink[];
  /** Holds the group still while the other groups scroll: "top" under the head, as Search, Inbox and Recent do, and "bottom" over the foot, under the free space, as a settings link or Trash does. */
  pinned?: 'top' | 'bottom';
};

export type SidebarGroup =
  | (GroupBase & {
      /** Heading above the group. Leave it out for a group with no heading. */
      label?: string;
      /** The name of a group that shows no heading. A heading, when there is one, names the group instead. */
      'aria-label'?: string;
      collapsible?: false;
    })
  | (GroupBase & {
      /** The heading. It names the toggle that folds the group. */
      label: string;
      'aria-label'?: never;
      /** The heading is a toggle with a chevron, and the group's links fold away under it. */
      collapsible: true;
      /** Whether the links are shown, when the caller holds the state. Pair it with onExpandedChange. */
      expanded?: boolean;
      /** Whether the links are shown at first, when the Sidebar holds the state. Defaults to true. */
      defaultExpanded?: boolean;
      /** Called with the next state when the toggle is pressed. */
      onExpandedChange?: (expanded: boolean) => void;
    });

/** A search button for the head of the rail. */
export type SidebarRailSearch = Omit<ComponentProps<'a'>, 'children' | 'aria-label' | 'onClick'> & {
  /** The accessible name and the tooltip, such as "Search tasks". */
  label: string;
  /** With no href the control is a button that does what this does, such as opening the product's search. */
  onClick?: (event: MouseEvent<HTMLElement>) => void;
} & DataAttributes;

export type SidebarProps = Omit<ComponentProps<'nav'>, 'children' | 'aria-label'> & {
  /** Groups of links, in order. */
  groups: SidebarGroup[];
  /** Accessible name of the navigation landmark. */
  label?: string;
  /** Above the groups, such as a workspace switcher and a search field. It stays put while the groups scroll. */
  head?: ReactNode;
  /** Below the groups, such as a SidebarPerson. It stays put while the groups scroll. */
  foot?: ReactNode;
  /** True fixes the 56px rail: glyphs only, a tooltip on hover and focus, and a count as a dot. Groups with a heading and the search field give way. False fixes the full sidebar. Leave it out and the width decides: the rail from 640 to 1023px wide, else the full sidebar, as it is in an AppShell drawer. */
  rail?: boolean;
  /** How the rail shows an unread count. "dot" is a small dot. "number" is a badge of 15px at the glyph's top corner, in the accent colours of the unfolded unread count, with a count above 99 read as "99+". The link's accessible name carries the count either way. A count that is not unread stays out of sight in the rail. Defaults to "dot". */
  railCount?: 'dot' | 'number';
  /** Keeps a search button in the head of the rail, where the search field gives way: a 36px raised control with the search glyph and a tooltip. With an href it is a link, else a button that calls onClick. Unfolded it is out of the way, and the head shows the product's own search field, such as an InputGroup. */
  railSearch?: SidebarRailSearch;
  /** How big the rail is. "md" is today's 56px rail. "lg" is for a product whose rail is its main navigation: a 60px rail of 36px tiles with 18px glyphs, the same current tile, the numbered badge placed for the larger tile and a 36px search button. The phone bar of an AppShell takes the 18px glyph too. Defaults to "md". */
  railSize?: 'md' | 'lg';
};

/** The title this file set on each row, so one the caller set is never touched. os.js does the same for plain HTML. */
const given = new WeakMap<HTMLElement, string>();

/** A name cut short by the row's width gets the full name as a native title while the pointer is over it. Text drawn out of sight in the rail is not cut: the rail's tooltip names it. */
const nameInFull = (event: MouseEvent<HTMLElement>) => {
  const row = event.currentTarget;
  const text = row.querySelector<HTMLElement>(`.${s.text}`) ?? row;
  const ours = given.get(row);
  if (row.title !== '' && row.title !== ours) return;
  if (text.offsetWidth > 1 && text.scrollWidth > text.clientWidth) {
    row.title = text.textContent ?? '';
    given.set(row, row.title);
  } else if (ours !== undefined) {
    row.removeAttribute('title');
    given.delete(row);
  }
};

/** The drag handlers of a row's li, for a link that has a drop. */
function dropOn(drop: SidebarDrop | undefined) {
  if (!drop) return undefined;
  return {
    onDragOver: (event: DragEvent<HTMLLIElement>) =>
      rowDrop.over(event.nativeEvent, event.currentTarget, drop),
    onDragLeave: (event: DragEvent<HTMLLIElement>) => rowDrop.leave(event.nativeEvent),
    onDrop: (event: DragEvent<HTMLLIElement>) =>
      rowDrop.drop(event.nativeEvent, event.currentTarget, drop),
  };
}

/** `rail`: the sidebar is fixed or folded to the rail, which has no more button. `tips`: the rail shows now, so the link carries its label as a tooltip. */
function LinkRow({ link, rail, tips }: { link: SidebarLink; rail: boolean; tips: boolean }) {
  if (link.links) return <BranchRow link={link} rail={rail} tips={tips} />;
  const { menu, menuLabel, drop, ...anchor } = link;
  return (
    <li data-menu={menu && !rail ? '' : undefined} {...dropOn(drop)}>
      {linkAnchor(anchor, tips, menu)}
      {menu && <MoreButton label={link.label} menuLabel={menuLabel} rail={rail} menu={menu} />}
    </li>
  );
}

type RowProps = Omit<ComponentProps<'a'>, 'ref'> & {
  /** The row is a button, as a link with no href and an onClick is. */
  button: boolean;
  text: string;
  rail: boolean;
};

/** The link or button of a row, a component of its own so a ContextMenu can hand its handlers to it and the rail's Tooltip can wrap the very element they land on. The Tooltip wraps it in both forms, so the row stays one element and moves when the rail switches. */
function RowControl({ button, text, rail, ...rest }: RowProps) {
  const control = button ? (
    <button {...(rest as ComponentProps<'button'>)} type="button" />
  ) : (
    <a {...rest} />
  );
  return (
    <Tooltip label={text} side="end" disabled={!rail}>
      {control}
    </Tooltip>
  );
}

function linkAnchor(
  link: Omit<LinkBase, 'menu' | 'menuLabel' | 'drop'>,
  rail: boolean,
  menu?: ReactNode,
): ReactElement {
  const { label: text, current, icon, dot, count, unread, className: linkClass, ...rest } = link;
  const lead = dot ? <StatusDot tone={dot.tone} label={dot.label} /> : icon && <Icon name={icon} />;
  const row = (
    <RowControl
      {...rest}
      button={rest.href === undefined && Boolean(rest.onClick)}
      text={text}
      rail={rail}
      className={cx(s.link, linkClass)}
      aria-current={current ? 'page' : undefined}
      onMouseEnter={(event) => {
        rest.onMouseEnter?.(event as MouseEvent<HTMLAnchorElement>);
        nameInFull(event);
      }}
    >
      {lead}
      <span className={s.text}>{text}</span>
      {count !== undefined && (
        <span
          className={s.count}
          data-unread={unread ? '' : undefined}
          data-over={Number(count) > 99 ? '' : undefined}
        >
          {count}
        </span>
      )}
    </RowControl>
  );
  return menu ? <ContextMenu target={row}>{menu}</ContextMenu> : row;
}

/** The button at the end of a row that opens its menu. The rail has none, and the row's context menu serves there. */
function MoreButton({
  label,
  menuLabel,
  rail,
  menu,
}: {
  label: string;
  menuLabel?: string;
  rail: boolean;
  menu: ReactNode;
}) {
  if (rail) return null;
  return (
    <Menu
      trigger={
        <IconButton
          className={s.more}
          icon="dots"
          size="sm"
          label={menuLabel ?? `Actions for ${label}`}
        />
      }
    >
      {menu}
    </Menu>
  );
}

type Branch = Extract<SidebarLink, { links: SidebarLink[] }>;

/** The row under an open branch that says its links are on the way or did not come. */
function PendingRow({ pending }: { pending: SidebarPending }) {
  if (pending.state === 'loading') {
    return (
      <li>
        <div className={s.note} data-state="loading">
          <VisuallyHidden role="status">{pending.label ?? 'Loading'}</VisuallyHidden>
          <Skeleton variant="text" length="long" />
        </div>
      </li>
    );
  }
  return (
    <li>
      <div className={s.note} data-state="failed">
        <span className={s.noteText} role="status">
          {pending.message}
        </span>
        <button type="button" className={s.retry} onClick={pending.onRetry}>
          {pending.retryLabel ?? 'Retry'}
        </button>
      </div>
    </li>
  );
}

function BranchRow({ link, rail, tips }: { link: Branch; rail: boolean; tips: boolean }) {
  const {
    links,
    pending,
    empty,
    toggleLabel,
    expanded: held,
    defaultExpanded,
    onExpandedChange,
    menu,
    menuLabel,
    drop,
    ...anchor
  } = link;
  const id = useId();
  const nest = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(() => defaultExpanded ?? links.some(holdsCurrent));
  const expanded = held ?? open;
  const toggle = (event: MouseEvent) => {
    const flip = () =>
      flushSync(() => {
        if (held === undefined) setOpen(!expanded);
        onExpandedChange?.(!expanded);
      });
    if (nest.current) fold(nest.current, flip, event.detail > 0);
    else flip();
  };
  return (
    <li className={s.branch} data-menu={menu && !rail ? '' : undefined} {...dropOn(drop)}>
      {linkAnchor(anchor, tips, menu)}
      <button
        type="button"
        className={s.disclosure}
        aria-label={toggleLabel ?? `Links under ${link.label}`}
        aria-expanded={expanded}
        aria-controls={id}
        onClick={toggle}
      >
        <Icon name="chevron-down" />
      </button>
      {menu && <MoreButton label={link.label} menuLabel={menuLabel} rail={rail} menu={menu} />}
      <ul
        ref={nest}
        className={s.nest}
        id={id}
        hidden={!expanded}
        inert={!expanded || undefined}
        aria-busy={pending?.state === 'loading' ? true : undefined}
      >
        {links.map((child) => (
          <LinkRow key={child.label} link={child} rail={false} tips={false} />
        ))}
        {pending && <PendingRow pending={pending} />}
        {!pending && empty && links.length === 0 && (
          <li>
            <div className={s.note} data-state="empty">
              <span className={s.noteText}>{empty}</span>
            </div>
          </li>
        )}
      </ul>
    </li>
  );
}

function Section({
  group,
  rail,
  tips,
  bar,
}: {
  group: SidebarGroup;
  rail: boolean;
  tips: boolean;
  /** The group is the one a phone bar is made of. */
  bar: boolean;
}) {
  const id = useId();
  const list = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(group.collapsible ? (group.defaultExpanded ?? true) : true);
  const expanded = group.collapsible ? (group.expanded ?? open) : true;
  const toggle = (event: MouseEvent) => {
    if (!group.collapsible) return;
    const flip = () =>
      flushSync(() => {
        if (group.expanded === undefined) setOpen(!expanded);
        group.onExpandedChange?.(!expanded);
      });
    if (list.current) fold(list.current, flip, event.detail > 0);
    else flip();
  };
  return (
    <div
      className={s.group}
      data-pinned={group.pinned}
      data-collapsible={group.collapsible ? '' : undefined}
      data-bar={bar ? '' : undefined}
    >
      {group.collapsible ? (
        <button
          type="button"
          className={s.toggle}
          aria-expanded={expanded}
          aria-controls={id}
          onClick={toggle}
          onMouseEnter={nameInFull}
        >
          <Icon name="chevron-down" />
          <span className={s.text}>{group.label}</span>
        </button>
      ) : (
        group.label && (
          <p className={s.label} aria-hidden="true" onMouseEnter={nameInFull}>
            {group.label}
          </p>
        )
      )}
      <ul
        ref={list}
        className={s.list}
        id={group.collapsible ? id : undefined}
        aria-label={group.label ?? group['aria-label']}
        hidden={!expanded}
        inert={!expanded || undefined}
      >
        {group.links.map((link) => (
          <LinkRow key={link.label} link={link} rail={rail} tips={tips} />
        ))}
      </ul>
    </div>
  );
}

function RailSearch({ search, shown }: { search: SidebarRailSearch; shown: boolean }) {
  const { label, className, ...rest } = search;
  const props = { className: cx(s.railSearch, className), 'aria-label': label };
  const control =
    rest.href === undefined ? (
      <button {...(rest as ComponentProps<'button'>)} {...props} type="button">
        <Icon name="search" />
      </button>
    ) : (
      <a {...rest} {...props}>
        <Icon name="search" />
      </a>
    );
  return (
    <Tooltip label={label} side="end" disabled={!shown}>
      {control}
    </Tooltip>
  );
}

function Head({
  head,
  railSearch,
  shown,
}: Pick<SidebarProps, 'head' | 'railSearch'> & { shown: boolean }) {
  if (!head && !railSearch) return null;
  return (
    <div className={s.head}>
      {head}
      {railSearch ? <RailSearch search={railSearch} shown={shown} /> : null}
    </div>
  );
}

/** A vertical navigation list on the canvas, with a current link, counts, status dots, folding groups and a rail form. With focus on a row, Down, Up, Home and End move over the rows that show, Right and Left open, close and climb branches, and typing a name moves to the next row that starts with it. Every link stays a Tab stop. */
export function Sidebar({
  groups,
  label = 'Sections',
  head,
  foot,
  rail,
  railCount = 'dot',
  railSearch,
  railSize = 'md',
  className,
  onKeyDown,
  ...rest
}: SidebarProps) {
  const tablet = useMedia(TABLET);
  const nav = useShellNav();
  // In an AppShell at 1024px and wider, a closed navigation folds the sidebar to the rail.
  const folded = rail ?? Boolean(nav && !nav.drawer && !nav.navOpen);
  useEffect(() => {
    document.addEventListener('dragend', rowDrop.end);
    return () => document.removeEventListener('dragend', rowDrop.end);
  }, []);
  const shown = rail ?? (folded || (tablet && !(nav?.drawer && nav.navOpen)));
  const top = groups.filter((group) => group.pinned === 'top');
  const bottom = groups.filter((group) => group.pinned === 'bottom');
  const section = (group: SidebarGroup) => (
    <Section
      key={group.label ?? groups.indexOf(group)}
      group={group}
      rail={folded}
      tips={shown}
      bar={nav?.phoneNav === 'bar' && group === groups[0]}
    />
  );
  return (
    <nav
      {...rest}
      className={cx(s.root, className)}
      aria-label={label}
      data-rail={folded ? '' : undefined}
      data-full={rail === false ? '' : undefined}
      data-rail-count={railCount === 'number' ? 'number' : undefined}
      data-rail-size={railSize === 'lg' ? 'lg' : undefined}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        sidebarKeys(event.nativeEvent, event.currentTarget);
      }}
    >
      <Head head={head} railSearch={railSearch} shown={shown} />
      {top.length > 0 ? <div className={s.pinned}>{top.map(section)}</div> : null}
      <div className={s.groups}>{groups.filter((group) => !group.pinned).map(section)}</div>
      {bottom.length > 0 ? <div className={s.pinned}>{bottom.map(section)}</div> : null}
      {foot ? <div className={s.foot}>{foot}</div> : null}
    </nav>
  );
}

export type SidebarPersonProps = Omit<ComponentProps<'div'>, 'children'> & {
  /** The signed-in person. Set beside a 20px avatar, and as the avatar alone in the rail. */
  name: string;
  /** Icon buttons at the end of the row, such as settings and help. They give way in the rail. */
  actions?: ReactNode;
};

/** The row for the signed-in person in the foot of a Sidebar: avatar, name and trailing icon buttons. */
export function SidebarPerson({ name, actions, className, ...rest }: SidebarPersonProps) {
  return (
    <div {...rest} className={cx(s.person, className)}>
      <Avatar name={name} size="sm" aria-hidden="true" />
      <span className={s.personName}>{name}</span>
      {actions && <span className={s.personActions}>{actions}</span>}
    </div>
  );
}

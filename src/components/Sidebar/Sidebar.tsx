import type { ComponentProps, ReactNode } from 'react';
import { cx } from '../../cx';
import { Icon, type GlyphName } from '../Icon';
import s from './Sidebar.module.css';

type DataAttributes = { [attribute: `data-${string}`]: string | undefined };

export type SidebarLink = Omit<ComponentProps<'a'>, 'children' | 'aria-current'> & {
  /** Link text. */
  label: string;
  /** Marks the page the person is on. Renders aria-current="page". */
  current?: boolean;
  /** A glyph before the label. */
  icon?: GlyphName;
  /** A number at the end of the row, such as unread items. */
  count?: number | string;
} & DataAttributes;

export type SidebarGroup = {
  /** Heading above the group. Leave it out for a group with no heading. */
  label?: string;
  /** Links in the group, in order. */
  links: SidebarLink[];
  /** Sits at the bottom of the sidebar, under the free space, as a settings link does. */
  pinned?: boolean;
};

export type SidebarProps = Omit<ComponentProps<'nav'>, 'children' | 'aria-label'> & {
  /** Groups of links, in order. */
  groups: SidebarGroup[];
  /** Accessible name of the navigation landmark. */
  label?: string;
  /** Above the groups, such as a workspace switcher and a search field. */
  head?: ReactNode;
  /** Below the groups, such as the signed-in person. */
  foot?: ReactNode;
};

/** A vertical navigation list on the canvas, with a current link and optional group headings. */
export function Sidebar({
  groups,
  label = 'Sections',
  head,
  foot,
  className,
  ...rest
}: SidebarProps) {
  return (
    <nav {...rest} className={cx(s.root, className)} aria-label={label}>
      {head ? <div className={s.head}>{head}</div> : null}
      <div className={s.groups}>
        {groups.map((group, index) => (
          <div
            key={group.label ?? index}
            className={s.group}
            data-pinned={group.pinned ? '' : undefined}
          >
            {group.label && (
              <p className={s.label} aria-hidden="true">
                {group.label}
              </p>
            )}
            <ul className={s.list} aria-label={group.label}>
              {group.links.map(
                ({ label: text, current, icon, count, className: linkClass, ...link }) => (
                  <li key={text}>
                    <a
                      {...link}
                      className={cx(s.link, linkClass)}
                      aria-current={current ? 'page' : undefined}
                    >
                      {icon || count !== undefined ? (
                        <>
                          {icon && <Icon name={icon} />}
                          <span className={s.text}>{text}</span>
                          {count !== undefined && <span className={s.count}>{count}</span>}
                        </>
                      ) : (
                        text
                      )}
                    </a>
                  </li>
                ),
              )}
            </ul>
          </div>
        ))}
      </div>
      {foot ? <div className={s.foot}>{foot}</div> : null}
    </nav>
  );
}

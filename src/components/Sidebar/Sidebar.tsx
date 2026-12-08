import type { ComponentProps } from 'react';
import { cx } from '../../cx';
import s from './Sidebar.module.css';

type DataAttributes = { [attribute: `data-${string}`]: string | undefined };

export type SidebarLink = Omit<ComponentProps<'a'>, 'children' | 'aria-current'> & {
  /** Link text. */
  label: string;
  /** Marks the page the person is on. Renders aria-current="page". */
  current?: boolean;
} & DataAttributes;

export type SidebarGroup = {
  /** Heading above the group. Leave it out for a group with no heading. */
  label?: string;
  /** Links in the group, in order. */
  links: SidebarLink[];
};

export type SidebarProps = Omit<ComponentProps<'nav'>, 'children' | 'aria-label'> & {
  /** Groups of links, in order. */
  groups: SidebarGroup[];
  /** Accessible name of the navigation landmark. */
  label?: string;
};

/** A vertical navigation list on the chrome tokens, with a current link and optional group headings. */
export function Sidebar({ groups, label = 'Sections', className, ...rest }: SidebarProps) {
  return (
    <nav {...rest} className={cx(s.root, className)} aria-label={label}>
      {groups.map((group, index) => (
        <div key={group.label ?? index} className={s.group}>
          {group.label && (
            <p className={s.label} aria-hidden="true">
              {group.label}
            </p>
          )}
          <ul className={s.list} aria-label={group.label}>
            {group.links.map(({ label: text, current, className: linkClass, ...link }) => (
              <li key={text}>
                <a
                  {...link}
                  className={cx(s.link, linkClass)}
                  aria-current={current ? 'page' : undefined}
                >
                  {text}
                </a>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

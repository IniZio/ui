import type { ComponentProps, ReactNode } from 'react';
import { cx } from '../../cx';
import s from './SidebarBrand.module.css';

export type SidebarBrandProps = Omit<ComponentProps<'div'>, 'children'> & {
  /** The product mark, an image or svg drawn at 18px. It is clipped to an 18px rounded square. */
  mark: ReactNode;
  /** The product name. A node is fine for a wordmark svg, which then carries its own accessible name. */
  name: ReactNode;
  /** Where the mark and name lead. With it they are one link; without it they are plain text. */
  href?: string;
  /** At the far end of the row, such as a WorkspaceSwitcher. It gives way in the rail. */
  end?: ReactNode;
};

/** The brand row for the head of a Sidebar: the product mark and name, and room at the end for a switcher. In the rail only the mark shows. */
export function SidebarBrand({ mark, name, href, end, className, ...rest }: SidebarBrandProps) {
  const inner = (
    <>
      <span className={s.mark}>{mark}</span>
      <span className={s.name}>{name}</span>
    </>
  );
  return (
    <div {...rest} className={cx(s.root, className)}>
      {href === undefined ? (
        <span className={s.home}>{inner}</span>
      ) : (
        <a className={s.home} href={href}>
          {inner}
        </a>
      )}
      {end ? <div className={s.end}>{end}</div> : null}
    </div>
  );
}

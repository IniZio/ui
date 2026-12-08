import type { ComponentProps, ReactNode } from 'react';
import { cx } from '../../cx';
import s from './TopBar.module.css';

type DataAttributes = { [attribute: `data-${string}`]: string | undefined };

export type TopBarLink = Omit<ComponentProps<'a'>, 'children' | 'aria-current'> & {
  /** Link text. */
  label: string;
  /** Marks the page the person is on. Renders aria-current="page". */
  current?: boolean;
} & DataAttributes;

export type TopBarProps = Omit<ComponentProps<'header'>, 'children'> & {
  /** Product name or logo, set in the brand face. */
  brand: ReactNode;
  /** Main navigation links, in order. */
  links?: TopBarLink[];
  /** Accessible name of the navigation landmark. */
  navLabel?: string;
  /** Right-hand slot for glyph buttons and account controls. */
  end?: ReactNode;
};

/** The 40px title bar on the chrome tokens: brand, main navigation with a current link, and a right-hand slot. */
export function TopBar({
  brand,
  links = [],
  navLabel = 'Main',
  end,
  className,
  ...rest
}: TopBarProps) {
  return (
    <header {...rest} className={cx(s.root, className)}>
      <div className={s.inner}>
        <span className={s.brand}>{brand}</span>
        {links.length > 0 && (
          <nav className={s.nav} aria-label={navLabel}>
            {links.map(({ label, current, className: linkClass, ...link }) => (
              <a
                key={label}
                {...link}
                className={cx(s.link, linkClass)}
                aria-current={current ? 'page' : undefined}
              >
                {label}
              </a>
            ))}
          </nav>
        )}
        {end && <div className={s.end}>{end}</div>}
      </div>
    </header>
  );
}

import type { ComponentProps, ReactElement } from 'react';
import { cx } from '../../cx';
import s from './Breadcrumb.module.css';

/** A page above the current one. Every ancestor has somewhere to go, so href is required. */
export type BreadcrumbAncestor = {
  label: string;
  href: string;
};

/** What a custom link must render: the class that styles it, the address and the text. */
export type BreadcrumbLinkProps = {
  href: string;
  className: string;
  children: string;
};

export type BreadcrumbProps = Omit<ComponentProps<'nav'>, 'children'> & {
  /** Ancestors from the root down to the parent of the current page. Leave it empty on a top-level page. */
  items: readonly BreadcrumbAncestor[];
  /** Label of the current page. It is text, never a link. */
  current: string;
  /** Renders one ancestor as the product's router link. Spread nothing else: the class and href are all it needs. */
  renderLink?: (link: BreadcrumbLinkProps, item: BreadcrumbAncestor) => ReactElement;
};

const plainLink = ({ href, className, children }: BreadcrumbLinkProps) => (
  <a href={href} className={className}>
    {children}
  </a>
);

/** The trail from the root to the current page. CSS draws the separators and cuts long labels with an ellipsis. */
export function Breadcrumb({
  items,
  current,
  renderLink = plainLink,
  className,
  'aria-label': label = 'Breadcrumb',
  ...rest
}: BreadcrumbProps) {
  return (
    <nav {...rest} aria-label={label} className={cx(s.root, className)}>
      <ol className={s.list}>
        {items.map((item, index) => (
          <li key={`${index}:${item.href}`} className={s.item}>
            {renderLink(
              { href: item.href, className: s.link as string, children: item.label },
              item,
            )}
          </li>
        ))}
        <li className={s.item}>
          <span className={s.current} aria-current="page">
            {current}
          </span>
        </li>
      </ol>
    </nav>
  );
}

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

type TopBarBase = Omit<ComponentProps<'header'>, 'children'> & {
  /** Right-hand slot for glyph buttons and account controls. */
  end?: ReactNode;
  /** A status text at the start of the end slot. It takes only the room the start and the end controls leave, and is cut with an ellipsis, down to nothing, before the start shrinks. */
  note?: ReactNode;
};

function End({ note, end }: Pick<TopBarBase, 'note' | 'end'>) {
  if (!note && !end) return null;
  return (
    <div className={s.end}>
      {note ? <span className={s.note}>{note}</span> : null}
      {end}
    </div>
  );
}

/** The title bar on the canvas: brand, main navigation with a current link, and a right-hand slot. */
export type TopBarCanvasProps = TopBarBase & {
  variant?: 'canvas';
  /** Product name or logo, set in the brand face. */
  brand: ReactNode;
  /** Main navigation links, in order. */
  links?: TopBarLink[];
  /** Accessible name of the navigation landmark. */
  navLabel?: string;
};

/** The header bar of a page inside the pane: it sticks to the top as the pane scrolls and draws its bottom hairline once content has moved under it. */
export type TopBarPaneProps = TopBarBase & {
  variant: 'pane';
  /** Left-hand slot, such as a sidebar toggle, a Breadcrumb and a favourite button. */
  start?: ReactNode;
  /** When the bottom hairline shows. `scroll` draws it once content has moved under the bar. `always` draws a ring hairline at every scroll position on opaque pane paper, for a bar over a Stage. */
  edge?: 'scroll' | 'always';
};

export type TopBarProps = TopBarCanvasProps | TopBarPaneProps;

/** A 48px bar. On the canvas it carries the brand and main navigation. In the pane it is the page's header: a start slot, an end slot and a hairline that shows only after the pane scrolls. */
export function TopBar(props: TopBarProps) {
  if (props.variant === 'pane') {
    const { variant, start, end, note, edge = 'scroll', className, ...rest } = props;
    return (
      <header
        {...rest}
        className={cx(s.root, className)}
        data-variant={variant}
        data-edge={edge === 'always' ? edge : undefined}
      >
        <div className={s.inner}>
          {start && <div className={s.start}>{start}</div>}
          <End note={note} end={end} />
        </div>
      </header>
    );
  }
  const { brand, links = [], navLabel = 'Main', end, note, className, variant, ...rest } = props;
  return (
    <header {...rest} className={cx(s.root, className)} data-variant={variant}>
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
        <End note={note} end={end} />
      </div>
    </header>
  );
}

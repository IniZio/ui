import { Children, type ComponentProps, type ReactNode } from 'react';
import { cx } from '../../cx';
import type { GlyphName } from '../../icons/glyphs';
import { Icon } from '../Icon/Icon';
import s from './LinkChip.module.css';

type LinkChipBase = Omit<ComponentProps<'a'>, 'children'> & {
  /** Where the link goes. */
  href: string;
  /** The strong text of the chip. It is the link's name. */
  label: string;
  /** Muted text after the label, such as when it was last used. It hides on a phone. */
  meta?: ReactNode;
  /** A trailing count. A zero still shows. */
  count?: ReactNode;
};

export type LinkChipProps = LinkChipBase &
  (
    | {
        /** A package glyph name, shown before the label. */
        glyph?: GlyphName;
        picture?: never;
      }
    | {
        /** A picture to show before the label, such as a micro Thumb. */
        picture?: ReactNode;
        glyph?: never;
      }
  );

/** A raised link for a shortcut, such as a saved task under a composer: a glyph or picture, a strong label, muted meta and a count. */
export function LinkChip({
  href,
  label,
  glyph,
  picture,
  meta,
  count,
  className,
  ...rest
}: LinkChipProps) {
  const lead = glyph !== undefined ? <Icon name={glyph} /> : picture;
  return (
    <a {...rest} href={href} className={cx(s.root, className)}>
      {lead !== undefined && lead !== null ? (
        <span className={s.lead} aria-hidden="true">
          {lead}
        </span>
      ) : null}
      <span className={s.label}>{label}</span>
      {meta !== undefined ? <span className={s.meta}>{meta}</span> : null}
      {count !== undefined ? <span className={s.count}>{count}</span> : null}
    </a>
  );
}

export type LinkChipsProps = ComponentProps<'div'>;

/** A centred, wrapping row of LinkChip. Each chip is a list item. Name the row with aria-label. */
export function LinkChips({ children, className, ...rest }: LinkChipsProps) {
  return (
    <div {...rest} role="list" className={cx(s.row, className)}>
      {Children.toArray(children).map((child, i) => (
        <div key={i} role="listitem" className={s.item}>
          {child}
        </div>
      ))}
    </div>
  );
}

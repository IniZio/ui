import type { ComponentProps } from 'react';
import { cx } from '../../cx';
import { renderGlyph, type GlyphSlot } from '../../glyph-slot';
import s from './Avatar.module.css';

/** A small mark on the avatar's corner that says why the person is shown, such as a mention or a failure. */
export type AvatarBadge = {
  /** The mark, by package glyph name or as a node. */
  glyph: GlyphSlot;
  /** What the mark means. It joins the avatar's accessible name. */
  label: string;
  /** neutral is the muted ink. bad is the error hue, for a failure. */
  tone?: 'neutral' | 'bad';
};

export type AvatarProps = Omit<ComponentProps<'span'>, 'children'> & {
  /** Who the avatar stands for. Read out by assistive technology, and the source of the initials. */
  name: string;
  /** Letters to show. Defaults to the first letters of the first and last word of the name. */
  initials?: string;
  /** Diameter: 24 in a title bar, 28 beside controls, 36 in a pane head. */
  size?: 'sm' | 'md' | 'lg';
  /** A mark on the lower end corner. It sits in a ring of the page colour. */
  badge?: AvatarBadge;
};

function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const first = words[0];
  const last = words.length > 1 ? words[words.length - 1] : undefined;
  return [first, last]
    .flatMap((word) => (word ? [Array.from(word)[0] ?? ''] : []))
    .join('')
    .toLocaleUpperCase();
}

/** A round person mark with initials. Neutral fill, no accent. */
export function Avatar({
  name,
  initials,
  size = 'md',
  badge,
  className,
  'aria-label': label,
  ...rest
}: AvatarProps) {
  if (!badge) {
    return (
      <span
        {...rest}
        className={cx(s.root, className)}
        role="img"
        aria-label={label ?? name}
        data-size={size}
      >
        {initials ?? initialsOf(name)}
      </span>
    );
  }
  return (
    <span className={cx(s.wrap, className)}>
      <span
        {...rest}
        className={s.root}
        role="img"
        aria-label={label ?? `${name}, ${badge.label}`}
        data-size={size}
      >
        {initials ?? initialsOf(name)}
      </span>
      <span className={s.badge} data-tone={badge.tone ?? 'neutral'} aria-hidden="true">
        {renderGlyph(badge.glyph)}
      </span>
    </span>
  );
}

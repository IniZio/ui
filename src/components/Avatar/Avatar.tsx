import type { ComponentProps } from 'react';
import { cx } from '../../cx';
import { Icon } from '../Icon/Icon';
import { renderGlyph, type GlyphSlot } from '../../glyph-slot';
import type { TagHue } from '../Tag';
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
  /** A person is round with initials. An agent, an AI author, is a rounded square with a bot glyph and no initials. */
  kind?: 'person' | 'agent';
  /** Letters to show. Defaults to the first letters of the first and last word of the name. A person only. */
  initials?: string;
  /** Diameter: 16 in a menu item, 20 in a dense row, 24 in a row or title bar, 32 in a pane head. */
  size?: 'xs' | 'sm' | 'md' | 'lg';
  /** A mark on the lower end corner. It sits in a ring of the page colour. */
  badge?: AvatarBadge;
  /** The hue of a person, from the names a Tag takes: a soft tint of it with initials in a deep shade of it. Neutral is the ink tint. */
  hue?: TagHue;
  /** One or two characters shown in an agent's square in place of the bot glyph, such as "Cl". At xs only the first shows, since two do not read in 16px. A person ignores it. */
  monogram?: string;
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

/** The letters an avatar shows. An agent with no monogram has none and shows the bot glyph. */
function lettersOf({ name, kind, initials, size, monogram }: AvatarProps) {
  if (kind !== 'agent') return initials ?? initialsOf(name);
  return (size === 'xs' && monogram ? Array.from(monogram)[0] : monogram) || undefined;
}

/** A round person mark with initials, or a rounded square agent mark with a glyph, on the ink tint or on a person's hue. No accent. */
export function Avatar({
  name,
  kind = 'person',
  initials,
  size = 'md',
  badge,
  hue = 'neutral',
  monogram,
  className,
  'aria-label': label,
  ...rest
}: AvatarProps) {
  const text = lettersOf({ name, kind, initials, size, monogram });
  const mark = text === undefined ? <Icon name="bot" /> : <span className={s.letters}>{text}</span>;
  const agent = kind === 'agent' ? 'agent' : undefined;
  const lettered = kind === 'agent' && monogram ? '' : undefined;
  if (!badge) {
    return (
      <span
        {...rest}
        className={cx(s.root, className)}
        role="img"
        aria-label={label ?? name}
        data-size={size}
        data-kind={agent}
        data-monogram={lettered}
        data-hue={hue === 'neutral' ? undefined : hue}
      >
        {mark}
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
        data-kind={agent}
        data-monogram={lettered}
        data-hue={hue === 'neutral' ? undefined : hue}
      >
        {mark}
      </span>
      <span className={s.badge} data-tone={badge.tone ?? 'neutral'} aria-hidden="true">
        {renderGlyph(badge.glyph)}
      </span>
    </span>
  );
}

import type { ComponentProps } from 'react';
import { cx } from '../../cx';
import s from './Avatar.module.css';

export type AvatarProps = Omit<ComponentProps<'span'>, 'children'> & {
  /** Who the avatar stands for. Read out by assistive technology, and the source of the initials. */
  name: string;
  /** Letters to show. Defaults to the first letters of the first and last word of the name. */
  initials?: string;
  /** Diameter: 24 in a title bar, 28 beside controls, 36 in a pane head. */
  size?: 'sm' | 'md' | 'lg';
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
export function Avatar({ name, initials, size = 'md', className, ...rest }: AvatarProps) {
  return (
    <span {...rest} className={cx(s.root, className)} role="img" aria-label={name} data-size={size}>
      {initials ?? initialsOf(name)}
    </span>
  );
}

import type { ComponentProps } from 'react';
import { cx } from '../../cx';
import { Avatar, type AvatarProps } from '../Avatar';
import s from './Byline.module.css';

export type BylineProps = Omit<ComponentProps<'span'>, 'children'> &
  Pick<AvatarProps, 'kind' | 'hue' | 'initials' | 'monogram'> & {
    /** Who did it. Set in the text colour beside the mark. */
    name: string;
    /** A muted remark after the name, such as the tool that acted for them. Pass it bare: the brackets are added. Leave it out for no brackets. */
    note?: string;
    /** The Avatar's diameter: 16 or 20. */
    size?: 'xs' | 'sm';
    /** false draws no mark, for a line that already has one beside it. */
    avatar?: boolean;
  };

/** One line that says who did something: a mark, the name, then an optional note in round brackets. It never wraps. A line too narrow for it cuts the note first and the name after, and the mark keeps its size. */
export function Byline({
  name,
  note,
  size = 'xs',
  avatar = true,
  kind,
  hue,
  initials,
  monogram,
  className,
  ...rest
}: BylineProps) {
  return (
    <span {...rest} className={cx(s.root, className)}>
      {avatar && (
        <Avatar
          name={name}
          size={size}
          kind={kind}
          hue={hue}
          initials={initials}
          monogram={monogram}
          aria-hidden="true"
        />
      )}
      <span className={s.name}>{name}</span>
      {note ? <span className={s.note}>{` (${note})`}</span> : null}
    </span>
  );
}

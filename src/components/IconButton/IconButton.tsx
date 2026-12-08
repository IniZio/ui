import type { ComponentProps } from 'react';
import { Icon, type GlyphName } from '../Icon';
import s from './IconButton.module.css';

export type IconButtonProps = Omit<ComponentProps<'button'>, 'children' | 'aria-label'> & {
  /** Accessible name and tooltip. Required, because the button shows no text. */
  label: string;
  /** Which glyph to draw. */
  icon: GlyphName;
  /** Control height and width. */
  size?: 'sm' | 'md';
};

/** A flat glyph button that takes the colour of where it sits and names itself for assistive technology. */
export function IconButton({
  label,
  icon,
  size = 'md',
  type = 'button',
  ...rest
}: IconButtonProps) {
  return (
    <button
      {...rest}
      type={type}
      className={s.root}
      aria-label={label}
      title={label}
      data-size={size}
    >
      <Icon name={icon} />
    </button>
  );
}

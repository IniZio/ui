import type { ComponentProps } from 'react';
import { Icon, type GlyphName } from '../Icon';
import { Tooltip } from '../Tooltip/Tooltip';
import { cx } from '../../cx';
import s from './IconButton.module.css';

export type IconButtonProps = Omit<ComponentProps<'button'>, 'children' | 'aria-label'> & {
  /** Accessible name. Also shown as a tooltip on hover and keyboard focus. Required, because the button shows no text. */
  label: string;
  /** Which glyph to draw. */
  icon: GlyphName;
  /** Control height and width. */
  size?: 'sm' | 'md';
};

/** A flat glyph button that takes the colour of where it sits, names itself for assistive technology and shows that name as a tooltip. */
export function IconButton({
  label,
  icon,
  size = 'md',
  type = 'button',
  className,
  ...rest
}: IconButtonProps) {
  return (
    <Tooltip label={label}>
      <button
        {...rest}
        type={type}
        className={cx(s.root, className)}
        aria-label={label}
        data-size={size}
      >
        <Icon name={icon} />
      </button>
    </Tooltip>
  );
}

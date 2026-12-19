import { useId } from 'react';
import { controlElement, type ControlProps } from '../../control-element';
import { Icon, type GlyphName } from '../Icon';
import { Tooltip } from '../Tooltip/Tooltip';
import { VisuallyHidden } from '../VisuallyHidden';
import { cx } from '../../cx';
import s from './IconButton.module.css';

type IconButtonOwn = {
  /** Accessible name. Also shown as a tooltip on hover and keyboard focus. Required, because the button shows no text. */
  label: string;
  /** What the tooltip says in place of the name, such as why the button is unavailable. The name stays the label, and this text is the button's description for assistive technology. */
  description?: string;
  /** Which glyph to draw. */
  icon: GlyphName;
  /** Control height and width. */
  size?: 'sm' | 'md';
  /** Accent fills the button with the theme's accent colour, for the one brand action of a screen. */
  variant?: 'default' | 'accent';
  /** A full circle, 8px larger than the control square, such as a send button. */
  round?: boolean;
  /** An action is running. The button keeps its look and size, shows a turning glyph, ignores presses, and keeps focus. */
  busy?: boolean;
};

/** A native button, or with `href` a link with the same look, name and tooltip. */
export type IconButtonProps = Omit<ControlProps, 'children' | 'aria-label'> & IconButtonOwn;

/**
 * A flat glyph button, or with `href` a link, that takes the colour of where it sits, names itself for assistive technology and shows that name as a tooltip.
 * Busy sets aria-busy and aria-disabled, not disabled, and the turning glyph takes the place of the button's own.
 */
export function IconButton({
  label,
  description,
  icon,
  size = 'md',
  variant = 'default',
  round = false,
  busy = false,
  className,
  ...rest
}: IconButtonProps) {
  const { Tag, attrs } = controlElement(rest, busy);
  const holder = useId();
  return (
    <Tooltip label={description ?? label}>
      <Tag
        {...attrs}
        className={cx(s.root, className)}
        aria-label={label}
        aria-describedby={
          description === undefined
            ? attrs['aria-describedby']
            : cx(attrs['aria-describedby'], holder)
        }
        data-size={size}
        data-variant={variant === 'default' ? undefined : variant}
        data-round={round ? '' : undefined}
        aria-busy={busy ? true : undefined}
      >
        <Icon name={icon} />
        {description === undefined ? null : (
          <VisuallyHidden id={holder}>{description}</VisuallyHidden>
        )}
        {busy ? <Icon className={s.glyph} name="status-run" /> : null}
      </Tag>
    </Tooltip>
  );
}

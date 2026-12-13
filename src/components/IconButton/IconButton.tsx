import { controlElement, type ControlProps } from '../../control-element';
import { Icon, type GlyphName } from '../Icon';
import { Tooltip } from '../Tooltip/Tooltip';
import { cx } from '../../cx';
import s from './IconButton.module.css';

type IconButtonOwn = {
  /** Accessible name. Also shown as a tooltip on hover and keyboard focus. Required, because the button shows no text. */
  label: string;
  /** Which glyph to draw. */
  icon: GlyphName;
  /** Control height and width. */
  size?: 'sm' | 'md';
};

/** A native button, or with `href` a link with the same look, name and tooltip. */
export type IconButtonProps = Omit<ControlProps, 'children' | 'aria-label'> & IconButtonOwn;

/** A flat glyph button, or with `href` a link, that takes the colour of where it sits, names itself for assistive technology and shows that name as a tooltip. */
export function IconButton({ label, icon, size = 'md', className, ...rest }: IconButtonProps) {
  const { Tag, attrs } = controlElement(rest);
  return (
    <Tooltip label={label}>
      <Tag {...attrs} className={cx(s.root, className)} aria-label={label} data-size={size}>
        <Icon name={icon} />
      </Tag>
    </Tooltip>
  );
}

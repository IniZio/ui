import type { ComponentProps } from 'react';
import { cx } from '../../cx';
import type { Dataset } from '../../dataset';
import { renderGlyph, type GlyphSlot } from '../../glyph-slot';
import { Icon } from '../Icon';
import s from './Tag.module.css';

/** The named hues a Tag can take. Neutral is a grey dot. The rest are the status hues plus purple and teal. */
export type TagHue = 'neutral' | 'red' | 'amber' | 'green' | 'blue' | 'purple' | 'teal';

export type TagProps = Omit<ComponentProps<'span'>, 'title' | 'children'> & {
  /** The label. A label that does not fit is cut with an ellipsis, and the whole text shows as the title. */
  children: string;
  /** The hue of the dot. The ring and the fill stay neutral. A tag with a glyph has no dot, so no hue. */
  hue?: TagHue;
  /** A leading glyph in place of the dot, by package name or as a node, such as a branch. It takes the icon grey. */
  glyph?: GlyphSlot;
  /** Shows a remove button after the label and calls this when it is pressed. */
  onRemove?: () => void;
  /** Props for the remove button. Its name defaults to "Remove" and the label. */
  removeProps?: Omit<ComponentProps<'button'>, 'children' | 'onClick'> & Dataset;
};

/** A small label chip: a coloured dot or a glyph, then a name. It can carry a remove button. */
export function Tag({
  children,
  hue = 'neutral',
  glyph,
  onRemove,
  removeProps,
  className,
  ...rest
}: TagProps) {
  return (
    <span
      {...rest}
      className={cx(s.root, className)}
      data-hue={glyph === undefined ? hue : undefined}
      data-form={glyph === undefined ? undefined : 'glyph'}
      title={children}
    >
      {glyph === undefined ? <i className={s.dot} aria-hidden="true" /> : renderGlyph(glyph)}
      <span className={s.text}>{children}</span>
      {onRemove && (
        <button
          type="button"
          aria-label={`Remove ${children}`}
          {...removeProps}
          className={cx(s.remove, removeProps?.className)}
          onClick={onRemove}
        >
          <Icon name="close" />
        </button>
      )}
    </span>
  );
}

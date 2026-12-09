import type { ComponentProps } from 'react';
import { cx } from '../../cx';
import { renderGlyph, type GlyphSlot } from '../../glyph-slot';
import s from './Badge.module.css';

export type BadgeTone = 'neutral' | 'accent' | 'ok' | 'warn' | 'bad' | 'info';

export type BadgeProps = ComponentProps<'span'> & {
  /** The tint and edge of the chip. Status tones colour the glyph; the text stays in the text colour. */
  tone?: BadgeTone;
  /** An optional leading glyph, by package name or as a node. */
  glyph?: GlyphSlot;
};

/** A small tinted chip with a short label, such as a state, a role or a count. */
export function Badge({ tone = 'neutral', glyph, children, className, ...rest }: BadgeProps) {
  return (
    <span {...rest} className={cx(s.root, className)} data-tone={tone}>
      {glyph !== undefined && renderGlyph(glyph)}
      {children}
    </span>
  );
}

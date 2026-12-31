import type { ComponentProps } from 'react';
import { GLYPHS, GLYPH_NAMES, GRID, type GlyphName } from '../../icons/glyphs';
import { cx } from '../../cx';
import s from './Icon.module.css';

export type { GlyphName } from '../../icons/glyphs';

export type IconProps = Omit<ComponentProps<'svg'>, 'children' | 'dangerouslySetInnerHTML'> & {
  /** Which glyph to draw. */
  name: GlyphName;
  /** Accessible name. Without one the icon is decorative and hidden from assistive technology. */
  label?: string;
};

const MARKUP = Object.fromEntries(
  GLYPH_NAMES.map((name) => [name, { __html: GLYPHS[name].body }]),
) as Record<GlyphName, { __html: string }>;

/** A glyph from the icon table, sized by --os-glyph and coloured by the text colour. */
export function Icon({ name, label, className, ...rest }: IconProps) {
  const a11y = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true };
  return (
    <svg
      {...rest}
      {...a11y}
      className={cx(s.root, className)}
      viewBox={`0 0 ${GRID} ${GRID}`}
      data-glyph={name}
      dangerouslySetInnerHTML={MARKUP[name]}
    />
  );
}

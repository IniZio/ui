import type { ReactNode } from 'react';
import { Icon } from './components/Icon/Icon';
import { GLYPH_NAMES, type GlyphName } from './icons/glyphs';

/** A package glyph by name, or any node to place as it is. A string that is not a glyph name does not type check. */
export type GlyphSlot = GlyphName | Exclude<ReactNode, string>;

export const isGlyphName = (glyph: GlyphSlot): glyph is GlyphName =>
  GLYPH_NAMES.includes(glyph as GlyphName);

export function renderGlyph(glyph: GlyphSlot): ReactNode {
  return isGlyphName(glyph) ? <Icon name={glyph} /> : glyph;
}

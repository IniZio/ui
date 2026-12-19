import type { ReactNode } from 'react';
import { Icon } from './components/Icon/Icon';
import { GLYPH_NAMES, type GlyphName } from './icons/glyphs';

/** A package glyph by name, or any node to place as it is. A string that is not a glyph name does not type check. */
export type GlyphSlot = GlyphName | Exclude<ReactNode, string>;

export const isGlyphName = (glyph: GlyphSlot): glyph is GlyphName =>
  GLYPH_NAMES.includes(glyph as GlyphName);

/** Bundlers replace it, as for React's own development checks. The build has no Node types. */
declare const process: { env: { NODE_ENV?: string } };

let named: Set<string> | undefined;

/** A slot holding a name rather than a node: a glyph name, or a string that got past the type. */
export const holdsName = (glyph: GlyphSlot): glyph is GlyphName | string =>
  typeof glyph === 'string';

/** A string that is not a glyph name renders nothing: it reached here past the type, and is never meant as text. Development says so once per string. */
export function renderGlyph(glyph: GlyphSlot): ReactNode {
  if (isGlyphName(glyph)) return <Icon name={glyph} />;
  if (!holdsName(glyph)) return glyph;
  if (process.env.NODE_ENV !== 'production' && !(named ??= new Set()).has(glyph)) {
    named.add(glyph);
    console.error(`@iniz/ui: "${glyph}" is not a glyph name, so the glyph slot renders nothing.`);
  }
  return null;
}

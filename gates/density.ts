import type { KeyStep, OpenStep } from './overlay.ts';

/** Expected computed sizes, in px, from docs/design-language.md. Both renderings must match. */
export const CONTROL_RADIUS = {
  default: 3,
  review: 2,
  host: 2,
  moor: 4,
  authgear: 4,
  workflow: 2,
} as const;

export const FLOAT_RADIUS_EXTRA = 2;

/** One fixed size the design language names, measured on the first element the selector finds. */
export type DensityRow = {
  name: string;
  selector: string;
  height?: number;
  fontSize?: number;
  lineHeight?: number;
  fontWeight?: number;
  border?: number;
  padding?: number;
  radius?: 'control' | 'float';
};

/**
 * What the gates know about one component. Lives in src/components/<Name>/<Name>.gates.ts as the
 * default export. reactOnly gives the reason a component has no plain-HTML fixture yet.
 */
export type ComponentGates = {
  density: readonly DensityRow[];
  reactOnly?: string;
  /** false when AllVariants has no hover, pressed or focus column, so the fixture forces none. */
  interactive?: false;
  /** Selector of AllVariants cells the parity gate also compares one by one, for small specimens. */
  parityCells?: string;
  /** An overlay: parity, axe and density run after this step opens it, in both renderings. */
  open?: OpenStep;
  /** Steps the keyboard gate runs on the story, the fixture, and the fixture inserted after load. */
  keyboard?: readonly KeyStep[];
};

import type { KeyStep, OpenStep } from './overlay.ts';
import type { ForcedState } from './pseudo.ts';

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

export type Side = 'top' | 'right' | 'bottom' | 'left';

/** One width for all four sides, or the widths of the sides that matter. */
export type Sides = number | { readonly [S in Side]?: number };

/** One fixed size the design language names. Every element the selector finds must have it. */
export type DensityRow = {
  name: string;
  selector: string;
  height?: number;
  fontSize?: number;
  lineHeight?: number;
  fontWeight?: number;
  border?: Sides;
  padding?: Sides;
  radius?: 'control' | 'float';
};

/** A reviewed difference between the fixture page and the hostile host page. */
export type GuestException = { selector: string; props: readonly string[]; reason: string };

/**
 * What the gates know about one component. Lives in src/components/<Name>/<Name>.gates.ts as the
 * default export. reactOnly gives the reason a component has no plain-HTML fixture yet.
 */
export type ComponentGates = {
  density: readonly DensityRow[];
  reactOnly?: string;
  /**
   * The states AllVariants forces, each as a data-state cell. Leave it out for a static component.
   * A declared state needs a cell, and a cell for hover, pressed or focus needs its declaration.
   */
  states?: readonly ForcedState[];
  /** Selector of AllVariants cells the parity gate also compares one by one, for small specimens. */
  parityCells?: string;
  /** An overlay: parity, axe and density run after this step opens it, in both renderings. */
  open?: OpenStep;
  /** Steps the keyboard gate runs on the story, the fixture, and the fixture inserted after load. */
  keyboard?: readonly KeyStep[];
  /**
   * Selectors of the elements whose children the product passes in. Those children are the host's:
   * the guest gate skips them, and its slot check places host content in each slot and expects
   * nothing of the package's on it.
   */
  slots?: readonly string[];
  /** Properties the guest gate does not compare on elements matching selector, each with its reason. */
  guestExceptions?: readonly GuestException[];
};

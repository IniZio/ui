import type { AlignRow } from './align.ts';
import type { KeyStep, OpenStep } from './overlay.ts';
import type { Theme, ViewportName } from './env.ts';
import type { ForcedState } from './pseudo.ts';

/** Expected computed sizes, in px, from docs/design-language.md. Both renderings must match. */
export const CONTROL_RADIUS = {
  default: 6,
  review: 6,
  host: 6,
  moor: 6,
  authgear: 6,
  workflow: 6,
} as const;

/** Radius by role, from the control radius: checkboxes take 3px off, marks 2px, sheets add 2, panes and dialogs 6, flat sheets have none. */
export const RADIUS_ROLE = {
  check: (control: number) => control - 3,
  mark: (control: number) => control - 2,
  control: (control: number) => control,
  sheet: (control: number) => control + 2,
  pane: (control: number) => control + 6,
  modal: (control: number) => control + 6,
  flat: () => 0,
} as const;

export type Side = 'top' | 'right' | 'bottom' | 'left';

/** The widths of the sides a row names. */
export type SideWidths = { readonly [S in Side]?: number };

/** One width for all four sides, or the widths of the sides that matter. */
export type Sides = number | SideWidths;

/** The sizes a coarse pointer may set differently from the row's own. */
export type CoarseSizes = Partial<
  Pick<
    DensityRow,
    'height' | 'width' | 'fontSize' | 'lineHeight' | 'fontWeight' | 'border' | 'padding'
  >
>;

/** The geometry a phone-width window measures instead of the row's own, where an overlay is a bottom sheet. */
export type PhoneSizes = Partial<
  Pick<DensityRow, 'height' | 'width' | 'border' | 'padding' | 'radius' | 'bottom'>
>;

/** The text sizes a theme may set differently from the row's own, such as a theme's title face. */
export type ThemeSizes = Partial<
  Pick<DensityRow, 'height' | 'fontSize' | 'lineHeight' | 'fontWeight'>
>;

/** One fixed size the design language names. Every element the selector finds must have it. */
export type DensityRow = {
  name: string;
  selector: string;
  height?: number;
  /** Width of the border box, for an element whose width the design language fixes. */
  width?: number;
  fontSize?: number;
  lineHeight?: number;
  fontWeight?: number;
  /** Exact values a coarse pointer measures instead of the row's own, at every width. Sizes not named keep the row's values. */
  coarse?: CoarseSizes;
  /** Exact values the phone viewport measures instead of the row's own and its coarse ones. */
  phone?: PhoneSizes;
  /** The viewports that measure the row. Leave out for every viewport. */
  at?: readonly ViewportName[];
  /** Measure this pseudo-element of each element, such as the grabber a sheet draws. */
  pseudo?: '::before' | '::after';
  /** Distance in px from the element's bottom edge to the bottom of the window. */
  bottom?: number;
  /** Exact values a theme measures instead of the row's own. Themes not named keep the row's values. */
  themes?: { readonly [T in Theme]?: ThemeSizes };
  border?: Sides;
  padding?: Sides;
  radius?: keyof typeof RADIUS_ROLE;
  /** The --os-* token, without its prefix, whose colour the element's text colour must be. */
  color?: string;
  /** The --os-* token whose colour the element's background colour must be. */
  background?: string;
  /**
   * The --os-* token whose colour the element's box-shadow must draw as a ring: a layer with no
   * offset, no blur and a spread above zero, inset or not. The look draws edges this way, not as
   * borders. The check does not read the ring's width.
   */
  edge?: string;
  /** Nothing the page paints later covers the element's centre, as for a glyph drawn over a control. */
  onTop?: true;
  /** The computed visibility, for a part that hides while idle and must not paint a layer. */
  visibility?: 'visible' | 'hidden';
  /** Whether the content is wider than the box: text cut with an ellipsis, or children that spill out of it. */
  clipped?: boolean;
};

/** The reads of a row that the colour gate makes on every pair, each by the name of a token. */
export const COLOUR_READS = ['color', 'background', 'edge'] as const;
export type ColourRead = (typeof COLOUR_READS)[number];

/** Whether the colour gate has anything to check on the row. */
export const readsColour = (row: DensityRow): boolean =>
  COLOUR_READS.some((read) => row[read] !== undefined);

/** A side's measure, such as borderTop or paddingLeft. */
export type SideMeasure = `${'border' | 'padding'}${Capitalize<Side>}`;

/** Everything a density check measures of an element. */
export type Measure =
  | 'height'
  | 'width'
  | 'bottom'
  | 'fontSize'
  | 'lineHeight'
  | 'fontWeight'
  | 'radius'
  | 'onTop'
  | 'visibility'
  | 'clipped'
  | ColourRead
  | SideMeasure;

/** What the page computes for the measures a row names, or what the row says they must be. */
export type Sizes = { [M in Measure]?: number | string };

/** An interactive element exempt from the 44 by 44 hit area, such as a link inside a sentence. */
export type HitAreaException = { selector: string; reason: string };

/** A reviewed difference between the fixture page and the hostile host page. */
export type GuestException = { selector: string; props: readonly string[]; reason: string };

/**
 * What the gates know about one component. Lives in src/components/<Name>/<Name>.gates.ts as the
 * default export. reactOnly gives the reason a component has no plain-HTML fixture yet.
 */
export type ComponentGates = {
  density: readonly DensityRow[];
  /** The alignments the alignment gate measures, typed in gates/align.ts. */
  align?: readonly AlignRow[];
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
  /** Steps the keyboard gate runs the same way at phone width, where the overlay is a bottom sheet. */
  phoneKeyboard?: readonly KeyStep[];
  /**
   * Selectors of the elements whose children the product passes in. Those children are the host's:
   * the guest gate skips them, and its slot check places host content in each slot and expects
   * nothing of the package's on it.
   */
  slots?: readonly string[];
  /** Properties the guest gate does not compare on elements matching selector, each with its reason. */
  guestExceptions?: readonly GuestException[];
  /** Interactive elements the hit-area gate does not hold to 44 by 44, each with its reason. */
  hitAreaExceptions?: readonly HitAreaException[];
};

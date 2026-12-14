import type { ViewportName } from './env.ts';

/** The largest offset, in px, the alignment gate allows between two centres or two edges. */
export const ALIGN_TOLERANCE = 0.5;

/** Gaps between siblings in a bar sit on this scale, in px. */
export const GAP_STEP = 4;

/** The glyph the package draws. A control whose only content is one of these centres it. */
export const GLYPH = 'svg.os-icon';

type Base = {
  name: string;
  /** The viewports that measure the row. Leave out for every viewport. */
  at?: readonly ViewportName[];
};

/**
 * Every element `control` finds holds one glyph and nothing else, and the glyph's centre is the
 * control's centre, as for an icon button, a menu trigger, a clear button or a close button.
 */
export type CentredRow = Base & {
  check: 'centred';
  control: string;
  /** The glyph inside each control. Leave out for the package's glyph. */
  glyph?: string;
  /** Only the vertical centre, for a glyph placed at one end of a field, such as a select's chevron. */
  axis?: 'y';
  /**
   * Measure the control and its glyph even where one is 1px wide or tall, such as a separator's grip
   * line. Leave out to skip them, as the gate does for every row by default.
   */
  hairlines?: true;
};

/**
 * In every element `row` finds, the first `mark` (a leading glyph, checkbox, avatar or status dot)
 * is vertically centred on the first line box of the first `label`.
 */
export type OnTextRow = Base & {
  check: 'on-text';
  row: string;
  mark: string;
  /** Relative to the row. Leave out for the row's own text outside the mark. */
  label?: string;
};

/**
 * In every element `bar` finds, the visible elements `items` finds (its children by default) that
 * share a line share a centre line, and the gap between neighbours on a line is on the 4px scale.
 */
export type BarRow = Base & {
  check: 'bar';
  bar: string;
  /** Relative to the bar. Leave out for the bar's children. */
  items?: string;
  /** Why the gaps of this bar are not on the scale, such as a bar that spreads its items apart. */
  freeGaps?: string;
};

/**
 * In every element `table` finds, the content of a head cell and of each body cell in the same
 * column share their start edge, or their end edge where the body cell aligns its text to the end,
 * or their centre where it centres it. Content is the cell's text and leaf elements, or what
 * `content` finds in the cell.
 */
export type ColumnRow = Base & {
  check: 'column';
  table: string;
  head: string;
  body: string;
  /** Relative to each cell, such as the checkbox of a selection column. */
  content?: string;
};

/** One alignment the design language asks of a component. */
export type AlignRow = CentredRow | OnTextRow | BarRow | ColumnRow;

/** The selector of a row that must name the component's class. */
export const scopeOf = (row: AlignRow): string => {
  switch (row.check) {
    case 'centred':
      return row.control;
    case 'on-text':
      return row.row;
    case 'bar':
      return row.bar;
    case 'column':
      return row.table;
  }
};

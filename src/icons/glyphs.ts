/**
 * Every glyph, drawn on a 16 grid. body is the SVG markup inside the 0 0 16 16 viewBox.
 * A filled glyph is painted with fill and no stroke; any other glyph is a round stroke, 1.1667 wide, set by Icon.
 * The React Icon and the dist/icons.svg sprite both render glyphMarkup, so they draw the same.
 */
export type Glyph = { body: string; filled: boolean };

export const GLYPHS = {
  alert: { body: '<path d="M8 2 1.5 13.5h13zM8 6.5v3M8 11.5h.01"/>', filled: false },
  'arrow-down': { body: '<path d="M8 3v10M4 9l4 4 4-4"/>', filled: false },
  'arrow-up': { body: '<path d="M8 13V3M4 7l4-4 4 4"/>', filled: false },
  bell: { body: '<path d="M4 7a4 4 0 0 1 8 0v3l1.5 2h-11L4 10zM6.5 14h3"/>', filled: false },
  box: { body: '<path d="M2 5l6-3 6 3v6l-6 3-6-3zM2 5l6 3 6-3M8 8v6"/>', filled: false },
  'chevron-down': { body: '<path d="M4 6l4 4 4-4"/>', filled: false },
  'chevron-left': { body: '<path d="M9.5 4 5.5 8l4 4"/>', filled: false },
  'chevron-right': { body: '<path d="M6.5 4l4 4-4 4"/>', filled: false },
  'chevron-up-down': { body: '<path d="M5 6l3-3 3 3M5 10l3 3 3-3"/>', filled: false },
  close: { body: '<path d="M4 4l8 8M12 4l-8 8"/>', filled: false },
  copy: {
    body: '<rect x="5.5" y="5.5" width="8.5" height="8.5" rx="1.5"/><path d="M3.5 10.5c-.8 0-1.5-.7-1.5-1.5V3.5C2 2.7 2.7 2 3.5 2H9c.8 0 1.5.7 1.5 1.5"/>',
    filled: false,
  },
  dots: { body: '<path d="M3.5 8h.01M8 8h.01M12.5 8h.01" stroke-width="2.2"/>', filled: false },
  download: { body: '<path d="M8 2.75v7.75M5 7.5l3 3 3-3M2.75 10v3.25h10.5V10"/>', filled: false },
  'external-link': {
    body: '<path d="M9.5 2.5h4v4M13.5 2.5 7.5 8.5M11.5 9.5v4h-9v-9h4"/>',
    filled: false,
  },
  folder: { body: '<path d="M2 3.5h4.25L7.5 5H14v7.5H2z"/>', filled: false },
  funnel: { body: '<path d="M2.5 3.5h11l-4.25 5v4l-2.5 1.25V8.5z"/>', filled: false },
  history: {
    body: '<path d="M2.5 8a5.5 5.5 0 1 0 1.7-4M2.5 2.75V5.5H5.25M8 5v3.25l2 1.25"/>',
    filled: false,
  },
  'message-square': { body: '<path d="M2.5 3.5h11v7.5H7l-3 2.5V11H2.5z"/>', filled: false },
  minus: { body: '<path d="M4 8h8" stroke-width="2"/>', filled: false },
  paperclip: {
    body: '<path d="M12.5 7.5 8 12a3 3 0 0 1-4.25-4.25l5-5a2 2 0 0 1 2.85 2.85l-5 5a1 1 0 0 1-1.4-1.4L9.5 5"/>',
    filled: false,
  },
  pause: {
    body: '<rect x="3.5" y="2.5" width="3" height="11" rx="0.75"/><rect x="9.5" y="2.5" width="3" height="11" rx="0.75"/>',
    filled: false,
  },
  play: { body: '<path d="M5 3.25v9.5L12.5 8z"/>', filled: false },
  plus: { body: '<path d="M8 3v10M3 8h10"/>', filled: false },
  refresh: {
    body: '<path d="M2.5 8a5.5 5.5 0 1 0 5.5-5.5 6 6 0 0 0-4.2 1.8L2.5 5.3"/><path d="M2.5 2.3v3h3"/>',
    filled: false,
  },
  search: { body: '<circle cx="7" cy="7" r="4.5"/><path d="M10.5 10.5l3.5 3.5"/>', filled: false },
  settings: {
    body: '<path d="M14.60 8.00L14.50 8.43L14.19 8.81L13.44 9.08L12.69 9.26L12.34 9.47L12.16 9.72L12.11 10.03L12.21 10.43L12.61 11.08L12.95 11.80L12.90 12.29L12.67 12.67L12.29 12.90L11.80 12.95L11.08 12.61L10.43 12.21L10.03 12.11L9.72 12.16L9.47 12.34L9.26 12.69L9.08 13.44L8.81 14.19L8.43 14.50L8.00 14.60L7.57 14.50L7.19 14.19L6.92 13.44L6.74 12.69L6.53 12.34L6.28 12.16L5.97 12.11L5.57 12.21L4.92 12.61L4.20 12.95L3.71 12.90L3.33 12.67L3.10 12.29L3.05 11.80L3.39 11.08L3.79 10.43L3.89 10.03L3.84 9.72L3.66 9.47L3.31 9.26L2.56 9.08L1.81 8.81L1.50 8.43L1.40 8.00L1.50 7.57L1.81 7.19L2.56 6.92L3.31 6.74L3.66 6.53L3.84 6.28L3.89 5.97L3.79 5.57L3.39 4.92L3.05 4.20L3.10 3.71L3.33 3.33L3.71 3.10L4.20 3.05L4.92 3.39L5.57 3.79L5.97 3.89L6.28 3.84L6.53 3.66L6.74 3.31L6.92 2.56L7.19 1.81L7.57 1.50L8.00 1.40L8.43 1.50L8.81 1.81L9.08 2.56L9.26 3.31L9.47 3.66L9.72 3.84L10.03 3.89L10.43 3.79L11.08 3.39L11.80 3.05L12.29 3.10L12.67 3.33L12.90 3.71L12.95 4.20L12.61 4.92L12.21 5.57L12.11 5.97L12.16 6.28L12.34 6.53L12.69 6.74L13.44 6.92L14.19 7.19L14.50 7.57Z"/><circle cx="8" cy="8" r="2"/>',
    filled: false,
  },
  stop: {
    body: '<circle cx="8" cy="8" r="6"/><path d="M6.25 6.25h3.5v3.5h-3.5z"/>',
    filled: false,
  },
  tick: { body: '<path d="M13.33 4 6 11.33 2.67 8"/>', filled: false },
  trash: {
    body: '<path d="M2.5 4.5h11M6 4.5V2.25h4V4.5M4 4.5l.75 9h6.5l.75-9M6.5 7v4M9.5 7v4"/>',
    filled: false,
  },
  upload: { body: '<path d="M8 10.5V2.75M5 5.75l3-3 3 3M2.75 10v3.25h10.5V10"/>', filled: false },
  'status-ok': {
    body: '<circle cx="8" cy="8" r="6.67"/><path d="M10.67 6 7 9.67 5.33 8"/>',
    filled: false,
  },
  'status-bad': {
    body: '<circle cx="8" cy="8" r="6.67"/><path d="M10 6 6 10M6 6l4 4"/>',
    filled: false,
  },
  'status-run': {
    body: '<circle cx="8" cy="8" r="6" opacity="0.25"/><path d="M14 8a6 6 0 0 0-6-6"/>',
    filled: false,
  },
  'status-warn': {
    body: '<circle cx="8" cy="8" r="6.67"/><path d="M8 5.33v2.67M8 10.67h.01"/>',
    filled: false,
  },
  'status-info': {
    body: '<circle cx="8" cy="8" r="6.67"/><circle cx="8" cy="8" r="0.67"/>',
    filled: false,
  },
  'status-neutral': {
    body: '<path d="M6.73 1.45a6.67 6.67 0 0 1 2.53 0"/><path d="M9.27 14.55a6.67 6.67 0 0 1 -2.53 0"/><path d="M11.74 2.48a6.67 6.67 0 0 1 1.79 1.8"/><path d="M1.45 9.27a6.67 6.67 0 0 1 0 -2.53"/><path d="M13.52 11.74a6.67 6.67 0 0 1 -1.8 1.79"/><path d="M14.55 6.73a6.67 6.67 0 0 1 0 2.53"/><path d="M2.48 4.26a6.67 6.67 0 0 1 1.8 -1.79"/><path d="M4.26 13.52a6.67 6.67 0 0 1 -1.79 -1.8"/>',
    filled: false,
  },
} as const satisfies Record<string, Glyph>;

export type GlyphName = keyof typeof GLYPHS;

export const GLYPH_NAMES = Object.keys(GLYPHS) as GlyphName[];

/** The markup both renderings draw: a filled glyph sits in a group that fills and drops the stroke. */
export function glyphMarkup(name: GlyphName): string {
  const { body, filled } = GLYPHS[name];
  return filled ? `<g fill="currentColor" stroke="none">${body}</g>` : body;
}

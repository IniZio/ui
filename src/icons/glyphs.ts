/**
 * Every glyph, drawn on a 16 grid. body is the SVG markup inside the 0 0 16 16 viewBox.
 * A filled glyph is painted with fill and no stroke; any other glyph is a 1.5 round stroke.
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
  copy: { body: '<path d="M2.5 6.5h7v7h-7zM6.5 6.5v-4h7v7h-4"/>', filled: false },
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
  pause: { body: '<path d="M6 4v8M10 4v8"/>', filled: false },
  play: { body: '<path d="M5 3.25v9.5L12.5 8z"/>', filled: false },
  plus: { body: '<path d="M8 3v10M3 8h10"/>', filled: false },
  refresh: {
    body: '<path d="M13 8a5 5 0 1 1-5-5c1.4 0 2.74.56 3.74 1.52L13 5.75M13 2.5v3.25h-3.25"/>',
    filled: false,
  },
  search: { body: '<circle cx="7" cy="7" r="4.5"/><path d="M10.5 10.5l3.5 3.5"/>', filled: false },
  settings: {
    body: '<circle cx="8" cy="8" r="2"/><path d="M8 1.75v1.5M8 12.75v1.5M1.75 8h1.5M12.75 8h1.5M3.6 3.6l1.05 1.05M11.35 11.35l1.05 1.05M3.6 12.4l1.05-1.05M11.35 4.65l1.05-1.05"/>',
    filled: false,
  },
  stop: {
    body: '<circle cx="8" cy="8" r="6"/><path d="M6.25 6.25h3.5v3.5h-3.5z"/>',
    filled: false,
  },
  tick: { body: '<path d="M3.5 8.5l3 3 6-7" stroke-width="2"/>', filled: false },
  trash: {
    body: '<path d="M2.5 4.5h11M6 4.5V2.25h4V4.5M4 4.5l.75 9h6.5l.75-9M6.5 7v4M9.5 7v4"/>',
    filled: false,
  },
  upload: { body: '<path d="M8 10.5V2.75M5 5.75l3-3 3 3M2.75 10v3.25h10.5V10"/>', filled: false },
  'status-ok': {
    body: '<path fill-rule="evenodd" d="M8 1.25a6.75 6.75 0 1 1 0 13.5a6.75 6.75 0 1 1 0-13.5ZM4.19 8.83L7.03 11.61L11.84 6.5L10.46 5.2L6.97 8.89L5.51 7.47Z"/>',
    filled: true,
  },
  'status-bad': {
    body: '<path fill-rule="evenodd" d="M8 1.25a6.75 6.75 0 1 1 0 13.5a6.75 6.75 0 1 1 0-13.5ZM5.38 9.27L6.73 10.62L8 9.34L9.27 10.62L10.62 9.27L9.34 8L10.62 6.73L9.27 5.38L8 6.66L6.73 5.38L5.38 6.73L6.66 8Z"/>',
    filled: true,
  },
  'status-run': {
    body: '<circle cx="8" cy="8" r="5.5" opacity="0.3"/><path d="M8 2.5a5.5 5.5 0 0 1 5.5 5.5"/>',
    filled: false,
  },
  'status-warn': {
    body: '<path fill-rule="evenodd" d="M8 1.5c.45 0 .86.24 1.08.63l5.75 10.2c.44.78-.12 1.75-1.02 1.75H2.19c-.9 0-1.46-.97-1.02-1.75l5.75-10.2c.22-.39.63-.63 1.08-.63ZM7.1 5.4H8.9V9.6H7.1ZM7.1 10.7H8.9V12.4H7.1Z"/>',
    filled: true,
  },
  'status-info': {
    body: '<path fill-rule="evenodd" d="M8 1.25a6.75 6.75 0 1 1 0 13.5a6.75 6.75 0 1 1 0-13.5ZM7.1 7.1H8.9V11.6H7.1ZM7.1 4.3H8.9V6H7.1Z"/>',
    filled: true,
  },
  'status-neutral': { body: '<circle cx="8" cy="8" r="3.5"/>', filled: true },
} as const satisfies Record<string, Glyph>;

export type GlyphName = keyof typeof GLYPHS;

export const GLYPH_NAMES = Object.keys(GLYPHS) as GlyphName[];

/** The markup both renderings draw: a filled glyph sits in a group that fills and drops the stroke. */
export function glyphMarkup(name: GlyphName): string {
  const { body, filled } = GLYPHS[name];
  return filled ? `<g fill="currentColor" stroke="none">${body}</g>` : body;
}

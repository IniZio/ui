/**
 * Every glyph, drawn on one GRID square and stroked STROKE wide with round caps and joins, set by Icon.
 * A mark that is filled says so in its body and fills with currentColor. source names where the path data comes from.
 * The React Icon and the dist/icons.svg sprite both render body, so they draw the same.
 */
export const GRID = 24;
export const STROKE = 1.75;

export type GlyphSource = 'lucide' | 'own';
export type Glyph = { body: string; source: GlyphSource };

export const GLYPHS = {
  alert: {
    body: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    source: 'lucide',
  },
  archive: {
    body: '<rect x="3" y="4" width="18" height="4.5" rx="1"/><path d="M5 8.5V19a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8.5M10 13h4"/>',
    source: 'lucide',
  },
  'arrow-down': { body: '<path d="M12 5v14"/><path d="m19 12-7 7-7-7"/>', source: 'lucide' },
  'arrow-right': { body: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>', source: 'lucide' },
  'arrow-up': { body: '<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>', source: 'lucide' },
  'arrow-up-down': {
    body: '<path d="m21 16-4 4-4-4"/><path d="M17 20V4"/><path d="m3 8 4-4 4 4"/><path d="M7 4v16"/>',
    source: 'lucide',
  },
  'at-sign': {
    body: '<circle cx="12" cy="12" r="4"/><path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-4 8"/>',
    source: 'lucide',
  },
  bell: {
    body: '<path d="M10.268 21a2 2 0 0 0 3.464 0"/><path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"/>',
    source: 'lucide',
  },
  'book-open': {
    body: '<path d="M12 5v16"/><path d="M20.001 19A2 2 0 0022 17V5a2 2 0 00-1.999-2L16 3.002A5 5 0 0012 5a5 5 0 00-4-2H4a2 2 0 00-2 2v12a2 2 0 001.999 2H8a5 5 0 014 2 5 5 0 014-2z"/>',
    source: 'lucide',
  },
  bot: {
    body: '<path d="M12 8V4H8"/><rect width="16" height="12" x="4" y="8" rx="2"/><path d="M2 14h2"/><path d="M20 14h2"/><path d="M15 13v2"/><path d="M9 13v2"/>',
    source: 'lucide',
  },
  box: {
    body: '<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
    source: 'lucide',
  },
  calendar: {
    body: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    source: 'lucide',
  },
  'chevron-down': { body: '<path d="m6 9 6 6 6-6"/>', source: 'lucide' },
  'chevron-left': { body: '<path d="m15 18-6-6 6-6"/>', source: 'lucide' },
  'chevron-right': { body: '<path d="m9 18 6-6-6-6"/>', source: 'lucide' },
  'chevron-up': { body: '<path d="m6 15 6-6 6 6"/>', source: 'lucide' },
  'chevron-up-down': {
    body: '<path d="m7 15 5 5 5-5"/><path d="m7 9 5-5 5 5"/>',
    source: 'lucide',
  },
  'circle-alert': {
    body: '<circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/>',
    source: 'lucide',
  },
  'circle-check': {
    body: '<circle cx="12" cy="12" r="10"/><path d="m16 9-5.5 5.5L8 12"/>',
    source: 'lucide',
  },
  'circle-dashed': {
    body: '<path d="M10.1 2.182a10 10 0 0 1 3.8 0"/><path d="M13.9 21.818a10 10 0 0 1-3.8 0"/><path d="M17.609 3.721a10 10 0 0 1 2.69 2.7"/><path d="M2.182 13.9a10 10 0 0 1 0-3.8"/><path d="M20.279 17.609a10 10 0 0 1-2.7 2.69"/><path d="M21.818 10.1a10 10 0 0 1 0 3.8"/><path d="M3.721 6.391a10 10 0 0 1 2.7-2.69"/><path d="M6.391 20.279a10 10 0 0 1-2.69-2.7"/>',
    source: 'lucide',
  },
  'circle-dot': {
    body: '<circle cx="12" cy="12" r="1"/><circle cx="12" cy="12" r="10"/>',
    source: 'lucide',
  },
  'circle-help': {
    body: '<circle cx="12" cy="12" r="9.25"/><path d="M9.3 9.4a2.8 2.8 0 0 1 5.4 1c0 1.8-2.7 2.3-2.7 4"/><path d="M12 17.6h.01"/>',
    source: 'lucide',
  },
  'circle-x': {
    body: '<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/>',
    source: 'lucide',
  },
  clock: { body: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>', source: 'lucide' },
  close: { body: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>', source: 'lucide' },
  code: {
    body: '<path d="m16 18 6-6-6-6"/><path d="m8 6-6 6 6 6"/>',
    source: 'lucide',
  },
  columns: {
    body: '<rect x="3.5" y="4" width="17" height="16" rx="2"/><path d="M9.2 4v16M14.8 4v16"/>',
    source: 'lucide',
  },
  copy: {
    body: '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
    source: 'lucide',
  },
  'corner-down-left': {
    body: '<path d="M20 4v7a4 4 0 0 1-4 4H4"/><path d="m9 10-5 5 5 5"/>',
    source: 'lucide',
  },
  dots: {
    body: '<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>',
    source: 'lucide',
  },
  download: {
    body: '<path d="M12 15V3"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/>',
    source: 'lucide',
  },
  'external-link': {
    body: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    source: 'lucide',
  },
  eye: {
    body: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
    source: 'lucide',
  },
  'eye-off': {
    body: '<path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49"/><path d="M14.084 14.158a3 3 0 0 1-4.242-4.242"/><path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143"/><path d="m2 2 20 20"/>',
    source: 'lucide',
  },
  'file-audio': {
    body: '<path d="M11.65 22H18a2 2 0 0 0 2-2V8a2.4 2.4 0 0 0-.706-1.706l-3.588-3.588A2.4 2.4 0 0 0 14 2H6a2 2 0 0 0-2 2v10.35"/><path d="M14 2v5a1 1 0 0 0 1 1h5"/><path d="M8 20v-7l3 1.474"/><circle cx="6" cy="20" r="2"/>',
    source: 'lucide',
  },
  'file-image': {
    body: '<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"/><path d="M14 2v5a1 1 0 0 0 1 1h5"/><circle cx="10" cy="12" r="2"/><path d="m20 17-1.296-1.296a2.41 2.41 0 0 0-3.408 0L9 22"/>',
    source: 'lucide',
  },
  'file-text': {
    body: '<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"/><path d="M14 2v5a1 1 0 0 0 1 1h5"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
    source: 'lucide',
  },
  'file-video': {
    body: '<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"/><path d="M14 2v5a1 1 0 0 0 1 1h5"/><path d="M15.033 13.44a.647.647 0 0 1 0 1.12l-4.065 2.352a.645.645 0 0 1-.968-.56v-4.704a.645.645 0 0 1 .967.56z"/>',
    source: 'lucide',
  },
  'file-x': {
    body: '<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"/><path d="M14 2v5a1 1 0 0 0 1 1h5"/><path d="m14.5 12.5-5 5"/><path d="m9.5 12.5 5 5"/>',
    source: 'lucide',
  },
  folder: {
    body: '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
    source: 'lucide',
  },
  'folder-open': {
    body: '<path d="m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2"/>',
    source: 'lucide',
  },
  funnel: { body: '<path d="M3.5 5h17l-6.5 7.6V19l-4-2v-4.4z"/>', source: 'lucide' },
  gauge: {
    body: '<path d="m12 15.25 3.5-3.5"/><path d="M3.8 18.75a9.25 9.25 0 1 1 16.4 0"/>',
    source: 'lucide',
  },
  'git-branch': {
    body: '<path d="M15 6a9 9 0 0 0-9 9V3"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/>',
    source: 'lucide',
  },
  'git-commit': {
    body: '<circle cx="12" cy="12" r="3.5"/><path d="M2.5 12h6M15.5 12h6"/>',
    source: 'lucide',
  },
  'git-pull-request-closed': {
    body: '<path d="m15.5 3.5 5 5"/><path d="m15.5 8.5 5-5"/><path d="M18 11.62V15"/><path d="M6 9v12"/><circle cx="18" cy="18" r="3"/><circle cx="6" cy="6" r="3"/>',
    source: 'lucide',
  },
  globe: {
    body: '<circle cx="12" cy="12" r="9.25"/><path d="M12 2.75c-2.6 2.3-3.9 5.4-3.9 9.25s1.3 6.95 3.9 9.25c2.6-2.3 3.9-5.4 3.9-9.25S14.6 5.05 12 2.75z"/><path d="M2.75 12h18.5"/>',
    source: 'lucide',
  },
  hash: {
    body: '<line x1="4" x2="20" y1="9" y2="9"/><line x1="4" x2="20" y1="15" y2="15"/><line x1="10" x2="8" y1="3" y2="21"/><line x1="16" x2="14" y1="3" y2="21"/>',
    source: 'lucide',
  },
  history: {
    body: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',
    source: 'lucide',
  },
  inbox: {
    body: '<polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
    source: 'lucide',
  },
  'key-round': {
    body: '<path d="M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z"/><circle cx="16.5" cy="7.5" r=".5" fill="currentColor"/>',
    source: 'lucide',
  },
  keyboard: {
    body: '<rect x="2.5" y="5.5" width="19" height="13" rx="2"/><path d="M6.5 10h.01M10 10h.01M14 10h.01M17.5 10h.01M7.5 14h9"/>',
    source: 'lucide',
  },
  layers: {
    body: '<path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z"/><path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12"/><path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17"/>',
    source: 'lucide',
  },
  'layout-dashboard': {
    body: '<rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/>',
    source: 'lucide',
  },
  link: {
    body: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    source: 'lucide',
  },
  list: {
    body: '<path d="M8.5 6H20M8.5 12H20M8.5 18H20"/><path d="M4 6h.01M4 12h.01M4 18h.01"/>',
    source: 'lucide',
  },
  'list-filter': {
    body: '<path d="M2 5h20"/><path d="M6 12h12"/><path d="M9 19h6"/>',
    source: 'lucide',
  },
  loader: {
    body: '<path d="M12 2v4"/><path d="m16.2 7.8 2.9-2.9"/><path d="M18 12h4"/><path d="m16.2 16.2 2.9 2.9"/><path d="M12 18v4"/><path d="m4.9 19.1 2.9-2.9"/><path d="M2 12h4"/><path d="m4.9 4.9 2.9 2.9"/>',
    source: 'lucide',
  },
  lock: {
    body: '<rect x="4.5" y="10.5" width="15" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
    source: 'lucide',
  },
  'log-out': {
    body: '<path d="M9 20.5H5.5a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2H9"/><path d="m16 16.5 4.5-4.5L16 7.5M20.5 12H9"/>',
    source: 'lucide',
  },
  mail: {
    body: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 7.5 8.5 6 8.5-6"/>',
    source: 'lucide',
  },
  'map-pin': {
    body: '<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
    source: 'lucide',
  },
  'message-circle': {
    body: '<path d="M20.5 12a8.5 8.5 0 0 1-12.4 7.5l-4.6 1 1-4.4A8.5 8.5 0 1 1 20.5 12z"/>',
    source: 'lucide',
  },
  'message-square': {
    body: '<path d="M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z"/>',
    source: 'lucide',
  },
  'message-square-plus': {
    body: '<path d="M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z"/><path d="M12 8v6"/><path d="M9 11h6"/>',
    source: 'lucide',
  },
  minus: { body: '<path d="M5 12h14"/>', source: 'lucide' },
  'panel-left': {
    body: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/>',
    source: 'lucide',
  },
  'panel-right': {
    body: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M15 3v18"/>',
    source: 'lucide',
  },
  paperclip: {
    body: '<path d="m16 6-8.414 8.586a2 2 0 0 0 2.829 2.829l8.414-8.586a4 4 0 1 0-5.657-5.657l-8.379 8.551a6 6 0 1 0 8.485 8.485l8.379-8.551"/>',
    source: 'lucide',
  },
  pause: {
    body: '<rect x="14" y="3" width="5" height="18" rx="1"/><rect x="5" y="3" width="5" height="18" rx="1"/>',
    source: 'lucide',
  },
  pencil: {
    body: '<path d="M4 20h4L19.5 8.5a2.1 2.1 0 0 0-3-3L5 17z"/><path d="m14.5 7.5 3 3"/>',
    source: 'lucide',
  },
  play: {
    body: '<path d="M4.5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 4.5 19z"/>',
    source: 'lucide',
  },
  plus: { body: '<path d="M5 12h14"/><path d="M12 5v14"/>', source: 'lucide' },
  'pr-0': { body: '<path d="M4 12h3.5M10.25 12h3.5M16.5 12h3.5"/>', source: 'own' },
  'pr-1': {
    body: '<g fill="currentColor" stroke="none"><rect x="3" y="13.5" width="4.5" height="6" rx="1"/><rect x="9.75" y="9" width="4.5" height="10.5" rx="1" opacity=".3"/><rect x="16.5" y="4.5" width="4.5" height="15" rx="1" opacity=".3"/></g>',
    source: 'own',
  },
  'pr-2': {
    body: '<g fill="currentColor" stroke="none"><rect x="3" y="13.5" width="4.5" height="6" rx="1"/><rect x="9.75" y="9" width="4.5" height="10.5" rx="1"/><rect x="16.5" y="4.5" width="4.5" height="15" rx="1" opacity=".3"/></g>',
    source: 'own',
  },
  'pr-3': {
    body: '<g fill="currentColor" stroke="none"><rect x="3" y="13.5" width="4.5" height="6" rx="1"/><rect x="9.75" y="9" width="4.5" height="10.5" rx="1"/><rect x="16.5" y="4.5" width="4.5" height="15" rx="1"/></g>',
    source: 'own',
  },
  refresh: {
    body: '<path d="M20 11a8 8 0 0 0-14-4.5L4 9"/><path d="M4 4v5h5"/><path d="M4 13a8 8 0 0 0 14 4.5L20 15"/><path d="M20 20v-5h-5"/>',
    source: 'lucide',
  },
  'rotate-ccw': {
    body: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
    source: 'lucide',
  },
  search: { body: '<path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/>', source: 'lucide' },
  settings: {
    body: '<path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915"/><circle cx="12" cy="12" r="3"/>',
    source: 'lucide',
  },
  sliders: {
    body: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
    source: 'lucide',
  },
  'sort-desc': { body: '<path d="M4 6h16M4 12h10M4 18h5"/>', source: 'lucide' },
  sparkles: {
    body: '<path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z"/><path d="M20 2v4"/><path d="M22 4h-4"/><circle cx="4" cy="20" r="2"/>',
    source: 'lucide',
  },
  star: {
    body: '<path d="m12 3.9 2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z"/>',
    source: 'lucide',
  },
  'star-fill': {
    body: '<path d="m12 3.9 2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z" fill="currentColor"/>',
    source: 'own',
  },
  'status-attention': {
    body: '<path d="M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20zM12 14.95a1.15 1.15 0 1 0 0 2.3a1.15 1.15 0 1 0 0-2.3zM10.9 12.3a1.1 1.1 0 0 0 2.2 0v-4.2a1.1 1.1 0 0 0-2.2 0z" fill="currentColor" stroke="none" fill-rule="evenodd"/>',
    source: 'own',
  },
  'status-bad': {
    body: '<path d="M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20zM12 10.444L14.222 8.222A1.1 1.1 0 0 1 15.778 9.778L13.556 12L15.778 14.222A1.1 1.1 0 0 1 14.222 15.778L12 13.556L9.778 15.778A1.1 1.1 0 0 1 8.222 14.222L10.444 12L8.222 9.778A1.1 1.1 0 0 1 9.778 8.222z" fill="currentColor" stroke="none" fill-rule="evenodd"/>',
    source: 'own',
  },
  'status-info': {
    body: '<path d="M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20zM12 6.75a1.15 1.15 0 1 0 0 2.3a1.15 1.15 0 1 0 0-2.3zM10.9 11.7a1.1 1.1 0 0 1 2.2 0v4.2a1.1 1.1 0 0 1-2.2 0z" fill="currentColor" stroke="none" fill-rule="evenodd"/>',
    source: 'own',
  },
  'status-neutral': {
    body: '<circle cx="12" cy="12" r="9.25"/><path d="M5.7 18.3 18.3 5.7"/>',
    source: 'own',
  },
  'status-ok': {
    body: '<path d="M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20zM7.122 13.178L9.922 15.978A1.1 1.1 0 0 0 11.511 15.943L17.011 9.943A1.1 1.1 0 0 0 15.389 8.457L10.665 13.61L8.678 11.622A1.1 1.1 0 0 0 7.122 13.178z" fill="currentColor" stroke="none" fill-rule="evenodd"/>',
    source: 'own',
  },
  'status-run': {
    body: '<circle cx="12" cy="12" r="9.25"/><path d="M12 6.75A5.25 5.25 0 0 1 12 17.25z" fill="currentColor" stroke="none"/>',
    source: 'own',
  },
  'status-wait': {
    body: '<circle cx="12" cy="12" r="9.25"/><path d="M12 7.5v5l3 1.8"/>',
    source: 'own',
  },
  'status-warn': {
    body: '<circle cx="12" cy="12" r="9.25"/><path d="M12 7.5v5l3 1.8"/>',
    source: 'own',
  },
  stop: {
    body: '<circle cx="12" cy="12" r="10"/><rect x="9" y="9" width="6" height="6" rx="1"/>',
    source: 'lucide',
  },
  sun: {
    body: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/>',
    source: 'lucide',
  },
  tag: {
    body: '<path d="M3.5 12.2V4.5a1 1 0 0 1 1-1h7.7a1 1 0 0 1 .7.3l8.1 8.1a1 1 0 0 1 0 1.4l-7.2 7.2a1 1 0 0 1-1.4 0l-8.1-8.1a1 1 0 0 1-.3-.7z"/><circle cx="8" cy="8" r="1.2"/>',
    source: 'lucide',
  },
  terminal: { body: '<path d="M12 19h8"/><path d="m4 17 6-6-6-6"/>', source: 'lucide' },
  tick: { body: '<path d="M20 6 9 17l-5-5"/>', source: 'lucide' },
  trash: {
    body: '<path d="M10 11v6"/><path d="M14 11v6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
    source: 'lucide',
  },
  unlink: {
    body: '<path d="m18.84 12.25 1.72-1.71h-.02a5.004 5.004 0 0 0-.12-7.07 5.006 5.006 0 0 0-6.95 0l-1.72 1.71"/><path d="m5.17 11.75-1.71 1.71a5.004 5.004 0 0 0 .12 7.07 5.006 5.006 0 0 0 6.95 0l1.71-1.71"/><line x1="8" x2="8" y1="2" y2="5"/><line x1="2" x2="5" y1="8" y2="8"/><line x1="16" x2="16" y1="19" y2="22"/><line x1="19" x2="22" y1="16" y2="16"/>',
    source: 'lucide',
  },
  upload: {
    body: '<path d="M12 15V3"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5"/>',
    source: 'lucide',
  },
  user: {
    body: '<circle cx="12" cy="8" r="3.8"/><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0"/>',
    source: 'lucide',
  },
  users: {
    body: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><path d="M16 3.128a4 4 0 0 1 0 7.744"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><circle cx="9" cy="7" r="4"/>',
    source: 'lucide',
  },
  zap: { body: '<path d="M13 3 5 13.5h6L10.5 21 19 10.5h-6z"/>', source: 'lucide' },
} as const satisfies Record<string, Glyph>;

export type GlyphName = keyof typeof GLYPHS;

export const GLYPH_NAMES = Object.keys(GLYPHS) as GlyphName[];

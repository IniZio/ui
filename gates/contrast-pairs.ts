export const TEXT_MIN = 4.5;
export const BOUNDARY_MIN = 3;

/** Surface tokens that text and control boundaries sit on. */
export const SURFACES = ['bg', 'raised', 'float', 'hover', 'pressed'] as const;

/** Title bar fills: at rest, behind a hovered nav link and behind the current one. */
export const CHROME = ['chrome', 'chrome-hover', 'chrome-current'] as const;

/** The smallest contrast between neighbouring nav steps on the title bar and sidebar. */
export const STEP_MIN = 1.12;

export type Pair = { group: string; fg: string; on: readonly string[]; min: number };

export const PAIRS: readonly Pair[] = [
  { group: 'body text', fg: 'text', on: SURFACES, min: TEXT_MIN },
  { group: 'muted text', fg: 'muted', on: SURFACES, min: TEXT_MIN },
  { group: 'link text', fg: 'accent', on: SURFACES, min: TEXT_MIN },
  { group: 'text on accent fill', fg: 'on-accent', on: ['accent-fill'], min: TEXT_MIN },
  {
    group: 'text on selected fill',
    fg: 'on-selected',
    on: ['selected', 'selected-hover', 'selected-pressed'],
    min: TEXT_MIN,
  },
  { group: 'text on primary fill', fg: 'on-primary', on: ['primary'], min: TEXT_MIN },
  { group: 'text on bad fill', fg: 'on-bad', on: ['bad-fill'], min: TEXT_MIN },
  { group: 'bad text', fg: 'bad', on: SURFACES, min: TEXT_MIN },
  { group: 'text on warn band', fg: 'text', on: ['warn-surface'], min: TEXT_MIN },
  { group: 'link text on warn band', fg: 'accent', on: ['warn-surface'], min: TEXT_MIN },
  { group: 'focus ring on warn band', fg: 'focus', on: ['warn-surface'], min: BOUNDARY_MIN },
  { group: 'text on title bar', fg: 'on-chrome', on: CHROME, min: TEXT_MIN },
  { group: 'title bar hover step', fg: 'chrome-hover', on: ['chrome'], min: STEP_MIN },
  { group: 'title bar current step', fg: 'chrome-current', on: ['chrome-hover'], min: STEP_MIN },
  { group: 'breadcrumb ancestor', fg: 'muted', on: SURFACES, min: TEXT_MIN },
  { group: 'breadcrumb separator', fg: 'line-strong', on: SURFACES, min: BOUNDARY_MIN },
  { group: 'meter default fill', fg: 'accent', on: SURFACES, min: BOUNDARY_MIN },
  { group: 'meter ok fill', fg: 'ok', on: SURFACES, min: BOUNDARY_MIN },
  { group: 'meter warn fill', fg: 'warn', on: SURFACES, min: BOUNDARY_MIN },
  { group: 'meter bad fill', fg: 'bad', on: SURFACES, min: BOUNDARY_MIN },
  { group: 'ok glyph', fg: 'ok', on: SURFACES, min: BOUNDARY_MIN },
  { group: 'warn glyph', fg: 'warn', on: [...SURFACES, 'warn-surface'], min: BOUNDARY_MIN },
  { group: 'bad glyph', fg: 'bad', on: ['warn-surface'], min: BOUNDARY_MIN },
  { group: 'info glyph', fg: 'info', on: SURFACES, min: BOUNDARY_MIN },
  { group: 'control boundary', fg: 'line-strong', on: SURFACES, min: BOUNDARY_MIN },
  { group: 'focus ring', fg: 'focus', on: SURFACES, min: BOUNDARY_MIN },
];

/** Tokens in tokens.css that no pair above measures, with the reason. */
export const LEFT_OUT: readonly { token: string; reason: string }[] = [
  { token: 'line', reason: 'Hairline between rows. It is decoration, not a control boundary.' },
  { token: 'rule', reason: 'Heavy rule under column heads, in text colour. It is decoration.' },
  { token: 'chrome-line', reason: 'Title bar bottom edge and sidebar end edge. It is decoration.' },
  {
    token: 'band-line',
    reason: 'Hairline that stands in for a band tone step in a flat theme. It is decoration.',
  },
  { token: 'warn-line', reason: 'No component draws it. Bands carry tone only.' },
  { token: 'disabled', reason: 'Inactive controls are exempt from the contrast rules.' },
  {
    token: 'primary-edge',
    reason: 'Edge of the primary fill. The label on the fill identifies the control.',
  },
  { token: 'current', reason: 'Alias of pressed, which is a surface above.' },
  {
    token: 'ink, on-ink',
    reason: 'Aliases of text and paper. The host theme reaches them as primary.',
  },
  { token: 'scrim, shadow-float', reason: 'Overlay and shadow, neither text nor a boundary.' },
  {
    token: 'sunken',
    reason: 'Removed. The well is raised, one tone step from the window, measured above.',
  },
  { token: 'faint', reason: 'Removed. Secondary text is muted only.' },
  { token: 'accent-soft', reason: 'Removed. Selection is one solid fill, measured as selected.' },
  {
    token: 'ok-soft, warn-soft, bad-soft, info-soft and the *-text aliases',
    reason:
      'Removed. Status colour appears on glyphs, error text and the warn band, all measured above.',
  },
];

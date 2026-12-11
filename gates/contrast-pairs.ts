export const TEXT_MIN = 4.5;
export const BOUNDARY_MIN = 3;

/** Surface tokens that text and control boundaries sit on. */
export const SURFACES = ['bg', 'raised', 'float', 'sunken', 'hover', 'pressed'] as const;

/** Soft tone tints behind badges and banners. */
export const TONE_SURFACES = ['ok-surface', 'warn-surface', 'bad-surface', 'info-surface'] as const;

/** Title bar fills: at rest, behind a hovered nav link and behind the current one. */
export const CHROME = ['chrome', 'chrome-hover', 'chrome-current'] as const;

/** The smallest contrast between neighbouring nav steps on the title bar and sidebar. */
export const STEP_MIN = 1.12;

export type Pair = { group: string; fg: string; on: readonly string[]; min: number };

export const PAIRS: readonly Pair[] = [
  { group: 'body text', fg: 'text', on: SURFACES, min: TEXT_MIN },
  { group: 'muted text', fg: 'muted', on: SURFACES, min: TEXT_MIN },
  {
    group: 'faint text',
    fg: 'faint',
    on: ['bg', 'raised', 'float', 'sunken', 'hover'],
    min: TEXT_MIN,
  },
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
  { group: 'text on tone tint', fg: 'text', on: TONE_SURFACES, min: TEXT_MIN },
  { group: 'link text on tone tint', fg: 'accent', on: TONE_SURFACES, min: TEXT_MIN },
  { group: 'focus ring on tone tint', fg: 'focus', on: TONE_SURFACES, min: BOUNDARY_MIN },
  {
    group: 'muted text on selected tint',
    fg: 'muted',
    on: ['selected', 'selected-hover', 'selected-pressed'],
    min: TEXT_MIN,
  },
  { group: 'text on title bar', fg: 'on-chrome', on: CHROME, min: TEXT_MIN },
  { group: 'title bar hover step', fg: 'chrome-hover', on: ['chrome'], min: STEP_MIN },
  { group: 'title bar current step', fg: 'chrome-current', on: ['chrome-hover'], min: STEP_MIN },
  { group: 'breadcrumb ancestor', fg: 'muted', on: SURFACES, min: TEXT_MIN },
  { group: 'breadcrumb separator', fg: 'line-strong', on: SURFACES, min: BOUNDARY_MIN },
  { group: 'meter default fill', fg: 'accent', on: SURFACES, min: BOUNDARY_MIN },
  { group: 'meter ok fill', fg: 'ok', on: SURFACES, min: BOUNDARY_MIN },
  { group: 'meter warn fill', fg: 'warn', on: SURFACES, min: BOUNDARY_MIN },
  { group: 'meter bad fill', fg: 'bad', on: SURFACES, min: BOUNDARY_MIN },
  { group: 'ok glyph', fg: 'ok', on: [...SURFACES, 'ok-surface', 'selected'], min: BOUNDARY_MIN },
  {
    group: 'warn glyph',
    fg: 'warn',
    on: [...SURFACES, 'warn-surface', 'selected'],
    min: BOUNDARY_MIN,
  },
  {
    group: 'bad glyph',
    fg: 'bad',
    on: ['warn-surface', 'bad-surface', 'selected'],
    min: BOUNDARY_MIN,
  },
  {
    group: 'info glyph',
    fg: 'info',
    on: [...SURFACES, 'info-surface', 'selected'],
    min: BOUNDARY_MIN,
  },
  { group: 'selected tile edge', fg: 'selected-line', on: ['raised', 'float'], min: BOUNDARY_MIN },
  { group: 'control boundary', fg: 'line-strong', on: SURFACES, min: BOUNDARY_MIN },
  { group: 'field focus ring', fg: 'focus', on: ['bg', 'raised', 'float'], min: BOUNDARY_MIN },
  { group: 'field invalid edge', fg: 'bad', on: ['bg', 'raised', 'float'], min: BOUNDARY_MIN },
  { group: 'focus ring', fg: 'focus', on: SURFACES, min: BOUNDARY_MIN },
];

/** Tokens in tokens.css that no pair above measures, with the reason. */
export const LEFT_OUT: readonly { token: string; reason: string }[] = [
  {
    token: 'ring, line, line-row, line-field, line-field-hover',
    reason:
      'Edge rings and hairlines at 5 to 14% of the ink. A field is identified by its label and placement; its focus ring and invalid edge are measured above.',
  },
  { token: 'ok-line, warn-line, bad-line, info-line', reason: 'Edge of a tone tint. Decoration.' },
  { token: 'disabled', reason: 'Inactive controls are exempt from the contrast rules.' },
  {
    token: 'icon',
    reason: 'Grey of a glyph beside a label. The label carries the meaning. Decoration.',
  },
  {
    token: 'track, meter-track, meter',
    reason:
      'Switch track off and the meter track and fill. The switch label and the meter value carry the meaning.',
  },
  {
    token: 'field, control, control-hover, chip, thumb, knob, tip, on-tip',
    reason:
      'Fills of controls, keys, segments, the switch knob and the tooltip, all at the surface or the text colour that the pairs above measure.',
  },
  { token: 'halo', reason: 'Soft glow outside the focus ring. The ring is measured as focus.' },
  { token: 'on-ink', reason: 'Tick on a checked box, paper on the ink fill.' },
  {
    token: 'scrim, shadow-*, primary-light',
    reason: 'Overlay, shadows and the light on a lit button, neither text nor a boundary.',
  },
];

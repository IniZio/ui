export const TEXT_MIN = 4.5;
export const BOUNDARY_MIN = 3;

/** Surface tokens that text and control boundaries sit on. */
export const SURFACES = ['bg', 'raised', 'float', 'sunken', 'hover', 'pressed'] as const;

/** Soft tone tints behind badges and banners. */
export const TONE_SURFACES = ['ok-surface', 'warn-surface', 'bad-surface', 'info-surface'] as const;

/** Recessed grounds: a field, a segmented well, a nested frame, the current sidebar item and a badge. */
export const RECESSED = ['field', 'well', 'frame', 'nav-current', 'badge', 'stage'] as const;

/** Bands and tinted frames under text: a group header band and the danger section frame. */
export const BANDS = ['band', 'bad-frame'] as const;

/** Raised grounds under text: a default button or select and a keycap. */
export const RAISED = ['control', 'chip'] as const;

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
  { group: 'text on recessed ground', fg: 'text', on: RECESSED, min: TEXT_MIN },
  { group: 'muted text on recessed ground', fg: 'muted', on: RECESSED, min: TEXT_MIN },
  { group: 'focus ring on recessed ground', fg: 'focus', on: RECESSED, min: BOUNDARY_MIN },
  {
    group: 'field invalid edge on recessed fill',
    fg: 'bad',
    on: ['field', 'well'],
    min: BOUNDARY_MIN,
  },
  { group: 'text on band and tinted frame', fg: 'text', on: BANDS, min: TEXT_MIN },
  { group: 'muted text on band and tinted frame', fg: 'muted', on: BANDS, min: TEXT_MIN },
  { group: 'focus ring on band and tinted frame', fg: 'focus', on: BANDS, min: BOUNDARY_MIN },
  { group: 'danger title on danger frame', fg: 'bad', on: ['bad-frame'], min: TEXT_MIN },
  { group: 'text on raised ground', fg: 'text', on: RAISED, min: TEXT_MIN },
  { group: 'muted text on raised ground', fg: 'muted', on: RAISED, min: TEXT_MIN },
  { group: 'danger text on raised ground', fg: 'bad', on: ['control'], min: TEXT_MIN },
  { group: 'danger text on its own tint', fg: 'bad', on: ['bad-surface'], min: TEXT_MIN },
  { group: 'focus ring on raised ground', fg: 'focus', on: RAISED, min: BOUNDARY_MIN },
  { group: 'tag hue dot', fg: 'purple', on: ['badge', 'raised'], min: BOUNDARY_MIN },
  { group: 'tag hue dot', fg: 'teal', on: ['badge', 'raised'], min: BOUNDARY_MIN },
  { group: 'avatar initials on its hue', fg: 'on-avatar-red', on: ['avatar-red'], min: TEXT_MIN },
  {
    group: 'avatar initials on its hue',
    fg: 'on-avatar-amber',
    on: ['avatar-amber'],
    min: TEXT_MIN,
  },
  {
    group: 'avatar initials on its hue',
    fg: 'on-avatar-green',
    on: ['avatar-green'],
    min: TEXT_MIN,
  },
  { group: 'avatar initials on its hue', fg: 'on-avatar-blue', on: ['avatar-blue'], min: TEXT_MIN },
  {
    group: 'avatar initials on its hue',
    fg: 'on-avatar-purple',
    on: ['avatar-purple'],
    min: TEXT_MIN,
  },
  { group: 'avatar initials on its hue', fg: 'on-avatar-teal', on: ['avatar-teal'], min: TEXT_MIN },
  { group: 'text on tooltip', fg: 'on-tip', on: ['tip'], min: TEXT_MIN },
  { group: 'text on ink fill', fg: 'on-ink', on: ['ink'], min: TEXT_MIN },
];

/** Tokens in tokens.css that no pair above measures, with the reason. */
export const LEFT_OUT: readonly { token: string; reason: string }[] = [
  {
    token: 'hair, etch-top, etch-bottom, frame-ring, badge-ring, highlight',
    reason:
      'A hairline width, the two lines of an etched separator, the edge of a nested frame and of a badge, and the top highlight of a frame. Decoration; the content they part carries the meaning.',
  },
  {
    token:
      'control-light*, primary-light*, bad-light*, check-light, tip-light, avatar-light, meter-light, thumb, knob, knob-on, key',
    reason:
      'Gradients, not colours. Each lies over a fill the pairs measure (control, primary, bad-fill, ink, tip, chip) and moves it by at most a few percent; the segment thumb, switch knob and keycap carry no text of their own beyond what the raised pairs measure.',
  },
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
    token: 'press-drop',
    reason: 'A length: how far a pressed label drops.',
  },
  { token: 'halo', reason: 'Soft glow outside the focus ring. The ring is measured as focus.' },
  {
    token: 'scrim, wash, shadow-*, primary-light',
    reason: 'Overlay, shadows and the light on a lit button, neither text nor a boundary.',
  },
];

export const TEXT_MIN = 4.5;
export const BOUNDARY_MIN = 3;

/** Surface tokens that text and control boundaries sit on. */
export const SURFACES = ['bg', 'raised', 'sunken', 'hover', 'selected'] as const;

export type Pair = { group: string; fg: string; on: readonly string[]; min: number };

export const PAIRS: readonly Pair[] = [
  { group: 'body text', fg: 'text', on: SURFACES, min: TEXT_MIN },
  { group: 'muted text', fg: 'muted', on: SURFACES, min: TEXT_MIN },
  { group: 'faint text', fg: 'faint', on: SURFACES, min: TEXT_MIN },
  { group: 'text on accent fill', fg: 'on-accent', on: ['accent-fill'], min: TEXT_MIN },
  { group: 'text on primary fill', fg: 'on-primary', on: ['primary'], min: TEXT_MIN },
  { group: 'text on bad fill', fg: 'on-bad', on: ['bad-fill'], min: TEXT_MIN },
  { group: 'ok text on soft', fg: 'ok-text', on: ['ok-soft'], min: TEXT_MIN },
  { group: 'warn text on soft', fg: 'warn-text', on: ['warn-soft'], min: TEXT_MIN },
  { group: 'bad text on soft', fg: 'bad-text', on: ['bad-soft'], min: TEXT_MIN },
  { group: 'info text on soft', fg: 'info-text', on: ['info-soft'], min: TEXT_MIN },
  { group: 'control boundary', fg: 'line-strong', on: SURFACES, min: BOUNDARY_MIN },
  { group: 'focus ring', fg: 'focus', on: SURFACES, min: BOUNDARY_MIN },
];

/** Tokens in tokens.css that no pair above measures, with the reason. */
export const LEFT_OUT: readonly { token: string; reason: string }[] = [
  { token: 'line', reason: 'Divider and panel edge. It is decoration, not a control boundary.' },
  { token: 'disabled', reason: 'Inactive controls are exempt from the contrast rules.' },
  { token: 'accent', reason: 'Link text. The brief lists no pair for it, so it is unmeasured.' },
  { token: 'ok-fill, warn-fill, info-fill', reason: 'tokens.css defines no fill token for them.' },
  { token: 'accent-soft', reason: 'Alias of selected, which is a surface above.' },
  {
    token: 'ink, on-ink',
    reason: 'Aliases of text and raised. The host theme reaches them as primary.',
  },
  { token: 'scrim, shadow-pop', reason: 'Overlay and shadow, neither text nor a boundary.' },
];

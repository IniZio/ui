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

export type Probe = {
  name: string;
  selector: string;
  height?: number;
  fontSize?: number;
  lineHeight?: number;
  fontWeight?: number;
  border?: number;
  padding?: number;
  radius: 'control' | 'float';
};

export const BUTTON_PROBES: readonly Probe[] = [
  {
    name: 'Button md',
    selector: '[data-variant="default"][data-size="md"][data-state="rest"]',
    height: 28,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: 500,
    border: 1,
    radius: 'control',
  },
  {
    name: 'Button sm',
    selector: '[data-variant="default"][data-size="sm"][data-state="rest"]',
    height: 26,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: 500,
    border: 1,
    radius: 'control',
  },
];

export const DIALOG_PROBE: Probe = {
  name: 'Dialog popup',
  selector: '[role="dialog"]',
  padding: 16,
  border: 0,
  radius: 'float',
};

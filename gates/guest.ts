/** The guest-mode gate: the package loaded beside a hostile host without base.css. */

/** The order the host's stylesheet and os.css load in, after the product's one @layer line. */
export const GUEST_ORDERS = ['host-first', 'os-first'] as const;
export type GuestOrder = (typeof GUEST_ORDERS)[number];

/** A host page with only the host stylesheet: the reference the host probes compare against. */
export const HOST_ONLY = 'host-only';

/** Computed values that must not change when the same fixture moves into the hostile host. */
export const GUEST_PROPS = [
  'color',
  'background-color',
  'font-family',
  'font-size',
  'line-height',
  'height',
  'border-top-width',
  'border-top-style',
  'border-top-color',
  'border-right-width',
  'border-bottom-width',
  'border-bottom-color',
  'border-left-width',
] as const;

/** One row per component: its fixture, and the elements whose computed values are compared. */
export const GUEST: readonly { component: string; selector: string }[] = [
  { component: 'Button', selector: '.os-button, .os-button > svg' },
  { component: 'Input', selector: '.os-input' },
  { component: 'Table', selector: '.os-table, .os-table th, .os-table td' },
  { component: 'Status', selector: '.os-status, .os-status > svg' },
];

/** Host elements that loading os.css must leave exactly as the host styled them. */
export const HOST_PROBES = ['body', '.host-button'] as const;

/** Markup the guest page adds after the fixture: a plain button the host styles. */
export const HOST_MARKUP =
  '<button type="button" class="host-button host-wide">Host button</button>';

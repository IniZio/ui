/** The guest-mode gate: the package loaded beside a hostile host without base.css. */

/** The order the host's stylesheet and os.css load in, after the product's one @layer line. */
export const GUEST_ORDERS = ['host-first', 'os-first'] as const;
export type GuestOrder = (typeof GUEST_ORDERS)[number];

/** A host page with only the host stylesheet: the reference the host probes compare against. */
export const HOST_ONLY = 'host-only';

/** Computed values of a package element that must not change when its fixture moves into the hostile host. */
export const GUEST_PROPS = [
  'display',
  'box-sizing',
  'color',
  'background-color',
  'font-family',
  'font-size',
  'font-weight',
  'line-height',
  'letter-spacing',
  'height',
  'margin-top',
  'margin-right',
  'margin-bottom',
  'margin-left',
  'padding-top',
  'padding-right',
  'padding-bottom',
  'padding-left',
  'border-top-width',
  'border-top-style',
  'border-top-color',
  'border-right-width',
  'border-bottom-width',
  'border-bottom-color',
  'border-left-width',
  'border-collapse',
  'list-style-type',
  'outline-style',
  'text-decoration-line',
  'text-decoration-thickness',
  'text-underline-offset',
] as const;

/** Host elements that loading os.css must leave exactly as the host styled them. */
export const HOST_PROBES = ['body', '.host-button'] as const;

/** Markup the guest page adds after the fixture: a plain button the host styles. */
export const HOST_MARKUP =
  '<button type="button" class="host-button host-wide">Host button</button>';

/**
 * Host content: what a product passes into a slot. The guest page places one copy in the body,
 * outside any package element, and the slot check places the same elements in every slot.
 */
export const HOST_CONTENT = [
  '<p data-host-probe="p">Host paragraph</p>',
  '<h2 data-host-probe="h2">Host heading</h2>',
  '<ul data-host-probe="ul"><li data-host-probe="li">Host item</li></ul>',
  '<a data-host-probe="a" href="#host">Host link</a>',
  '<button data-host-probe="button" type="button">Host action</button>',
  '<input data-host-probe="input" type="text" aria-label="Host field" value="Host">',
].join('');

/** The probes that take focus, so the slot check also compares their focus ring. */
export const FOCUSABLE_PROBES = ['a', 'button', 'input'] as const;

/**
 * The properties a package never sets on a host element (docs/adding-a-component.md). The slot
 * check reads them on host content in a slot and on the same content outside the package, in a
 * host element that hands down what the slot hands down, so type flowing in is no difference.
 */
export const SLOT_PROPS = [
  'display',
  'box-sizing',
  'margin-top',
  'margin-right',
  'margin-bottom',
  'margin-left',
  'padding-top',
  'padding-right',
  'padding-bottom',
  'padding-left',
  'border-top-width',
  'border-right-width',
  'border-bottom-width',
  'border-left-width',
  'border-top-style',
  'border-right-style',
  'border-bottom-style',
  'border-left-style',
  'border-top-color',
  'border-right-color',
  'border-bottom-color',
  'border-left-color',
  'border-radius',
  'background-color',
  'box-shadow',
  'list-style-type',
  'list-style-position',
  'list-style-image',
  'outline-style',
  'outline-width',
  'outline-color',
  'outline-offset',
  'text-decoration-line',
  'text-decoration-style',
  'text-decoration-color',
  'text-decoration-thickness',
  'text-underline-offset',
  'color',
  'font-family',
  'font-size',
  'font-weight',
  'line-height',
] as const;

/** What a slot hands its children: the inherited values, and the display that blockifies them. */
export const SLOT_CONTEXT = [
  'display',
  'color',
  'font-family',
  'font-size',
  'font-style',
  'font-weight',
  'line-height',
  'letter-spacing',
  'word-spacing',
  'text-transform',
  'text-align',
  'white-space',
  'visibility',
  'cursor',
  'list-style-type',
  'list-style-position',
] as const;

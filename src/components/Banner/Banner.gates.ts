import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Banner band',
      selector: '.os-banner[data-tone="warn"]',
      height: 40,
      fontSize: 14,
      lineHeight: 20,
      border: 1,
      radius: 'sheet',
    },
    { name: 'Banner glyph', selector: '.os-banner[data-tone="warn"] > svg', height: 16 },
    {
      name: 'Banner action',
      selector: '.os-banner-action a[data-state="rest"]',
      fontSize: 14,
      lineHeight: 20,
      fontWeight: 500,
    },
  ],
  states: ['hover', 'pressed', 'focus'],
  slots: ['.os-banner-text', '.os-banner-action'],
} satisfies ComponentGates;

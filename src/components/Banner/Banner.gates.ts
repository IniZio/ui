import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Banner band',
      selector: '.os-banner[data-tone="warn"]',
      height: 36,
      fontSize: 13,
      lineHeight: 18,
      border: 0,
      radius: 'sheet',
    },
    { name: 'Banner glyph', selector: '.os-banner[data-tone="warn"] > svg', height: 14 },
    {
      name: 'Banner action',
      selector: '.os-banner-action a[data-state="rest"]',
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 480,
    },
  ],
  states: ['hover', 'pressed', 'focus'],
  slots: ['.os-banner-text', '.os-banner-action'],
} satisfies ComponentGates;

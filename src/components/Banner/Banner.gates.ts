import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Banner band',
      selector: '[data-tone="warn"]',
      height: 28,
      fontSize: 13,
      lineHeight: 18,
      border: 0,
    },
    { name: 'Banner glyph', selector: '[data-tone="warn"] > svg', height: 14 },
    {
      name: 'Banner action',
      selector: 'a[data-state="rest"]',
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 500,
    },
  ],
} satisfies ComponentGates;

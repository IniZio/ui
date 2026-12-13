import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'PageActions in the header',
      selector: '.os-page-actions',
      height: 28,
      padding: 0,
      coarse: { height: 36 },
      at: ['desktop', 'tablet'],
    },
    {
      name: 'PageActions bar on a phone',
      selector: '.os-page-actions',
      width: 390,
      height: 52,
      padding: { top: 8, right: 16, bottom: 8, left: 16 },
      bottom: 0,
      at: ['phone'],
    },
  ],
} satisfies ComponentGates;

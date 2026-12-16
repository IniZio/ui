import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Thumb micro box',
      selector: '.os-thumb[data-size="micro"]',
      width: 24,
      height: 16,
      border: 0,
      padding: 0,
      coarse: { width: 27, height: 18 },
    },
    { name: 'Thumb fill box', selector: '.os-thumb[data-size="fill"]', border: 0, padding: 0 },
    { name: 'Thumb mosaic', selector: '.os-thumb-mosaic', border: 0, padding: 0 },
  ],
  slots: ['.os-thumb-fallback'],
} satisfies ComponentGates;

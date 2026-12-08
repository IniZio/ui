import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Textarea',
      selector: '[data-state="rest"]',
      fontSize: 13,
      lineHeight: 18,
      border: 1,
      padding: 4,
      radius: 'control',
    },
  ],
} satisfies ComponentGates;

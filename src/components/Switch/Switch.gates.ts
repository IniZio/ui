import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Switch row',
      selector: 'label:has([data-state="rest"])',
      height: 28,
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 400,
    },
    {
      name: 'Switch track',
      selector: 'input[data-state="rest"]',
      height: 18,
      border: 1,
      radius: 'control',
    },
  ],
} satisfies ComponentGates;

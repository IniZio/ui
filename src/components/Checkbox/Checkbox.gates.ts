import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Checkbox row',
      selector: 'label:has([data-state="rest"])',
      height: 28,
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 400,
    },
    {
      name: 'Checkbox box',
      selector: 'input[data-state="rest"]',
      height: 14,
      border: 1,
    },
  ],
} satisfies ComponentGates;

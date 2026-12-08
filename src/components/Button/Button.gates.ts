import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Button md',
      selector: '[data-variant="default"][data-size="md"][data-state="rest"]',
      height: 28,
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 500,
      border: 1,
      radius: 'control',
    },
    {
      name: 'Button sm',
      selector: '[data-variant="default"][data-size="sm"][data-state="rest"]',
      height: 26,
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 500,
      border: 1,
      radius: 'control',
    },
  ],
} satisfies ComponentGates;

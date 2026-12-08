import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Input md',
      selector: '[data-size="md"][data-state="rest"]',
      height: 28,
      fontSize: 13,
      lineHeight: 18,
      border: 1,
      padding: 0,
      radius: 'control',
    },
    {
      name: 'Input sm',
      selector: '[data-size="sm"][data-state="rest"]',
      height: 26,
      fontSize: 13,
      lineHeight: 18,
      border: 1,
      padding: 0,
      radius: 'control',
    },
  ],
} satisfies ComponentGates;

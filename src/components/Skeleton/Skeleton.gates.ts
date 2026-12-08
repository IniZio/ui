import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    { name: 'Skeleton text', selector: '[data-variant="text"]', height: 18, padding: 3 },
    {
      name: 'Skeleton control',
      selector: '[data-variant="control"]',
      height: 28,
      radius: 'control',
    },
    { name: 'Skeleton circle sm', selector: '[data-variant="circle"][data-size="sm"]', height: 24 },
    { name: 'Skeleton circle md', selector: '[data-variant="circle"][data-size="md"]', height: 28 },
    { name: 'Skeleton circle lg', selector: '[data-variant="circle"][data-size="lg"]', height: 36 },
  ],
  interactive: false,
  parityCells: '.specimen-cell',
} satisfies ComponentGates;

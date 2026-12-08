import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Skeleton text',
      selector: '.os-skeleton[data-variant="text"]',
      height: 18,
      padding: { top: 3, bottom: 3 },
    },
    {
      name: 'Skeleton control',
      selector: '.os-skeleton[data-variant="control"]',
      height: 28,
      radius: 'control',
    },
    {
      name: 'Skeleton circle sm',
      selector: '.os-skeleton[data-variant="circle"][data-size="sm"]',
      height: 24,
    },
    {
      name: 'Skeleton circle md',
      selector: '.os-skeleton[data-variant="circle"][data-size="md"]',
      height: 28,
    },
    {
      name: 'Skeleton circle lg',
      selector: '.os-skeleton[data-variant="circle"][data-size="lg"]',
      height: 36,
    },
  ],
  parityCells: '.specimen-cell',
} satisfies ComponentGates;

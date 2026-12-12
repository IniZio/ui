import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Skeleton text',
      selector: '.os-skeleton[data-variant="text"]',
      height: 20,
      padding: { top: 4, bottom: 4 },
      radius: 'mark',
    },
    {
      name: 'Skeleton control',
      selector: '.os-skeleton[data-variant="control"]',
      height: 28,
      radius: 'control',
      coarse: { height: 36 },
    },
    {
      name: 'Skeleton circle sm',
      selector: '.os-skeleton[data-variant="circle"][data-size="sm"]',
      height: 20,
      coarse: { height: 24 },
    },
    {
      name: 'Skeleton circle md',
      selector: '.os-skeleton[data-variant="circle"][data-size="md"]',
      height: 24,
      coarse: { height: 28 },
    },
    {
      name: 'Skeleton circle lg',
      selector: '.os-skeleton[data-variant="circle"][data-size="lg"]',
      height: 32,
    },
  ],
  parityCells: '.specimen-cell',
} satisfies ComponentGates;

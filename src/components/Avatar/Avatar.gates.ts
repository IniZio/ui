import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Avatar sm',
      selector: '.os-avatar[data-size="sm"]',
      height: 24,
      fontSize: 11,
      fontWeight: 600,
    },
    {
      name: 'Avatar md',
      selector: '.os-avatar[data-size="md"]',
      height: 28,
      fontSize: 12,
      fontWeight: 600,
    },
    {
      name: 'Avatar lg',
      selector: '.os-avatar[data-size="lg"]',
      height: 36,
      fontSize: 13,
      fontWeight: 600,
    },
  ],
  parityCells: '.specimen-cell',
} satisfies ComponentGates;

import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Avatar sm',
      selector: '.os-avatar[data-size="sm"]',
      height: 20,
      fontSize: 10,
      fontWeight: 560,
    },
    {
      name: 'Avatar md',
      selector: '.os-avatar[data-size="md"]',
      height: 24,
      fontSize: 11,
      fontWeight: 560,
    },
    {
      name: 'Avatar lg',
      selector: '.os-avatar[data-size="lg"]',
      height: 32,
      fontSize: 12,
      fontWeight: 560,
    },
    {
      name: 'Avatar badge',
      selector: '.os-avatar-badge',
      height: 12,
      width: 12,
    },
  ],
  parityCells: '.specimen-cell',
} satisfies ComponentGates;

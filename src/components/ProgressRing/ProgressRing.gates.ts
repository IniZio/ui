import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'ProgressRing sm',
      selector: '.os-progress-ring[data-size="sm"]',
      width: 14,
      height: 14,
      border: 0,
      padding: 0,
    },
    {
      name: 'ProgressRing md',
      selector: '.os-progress-ring[data-size="md"]',
      width: 20,
      height: 20,
      border: 0,
      padding: 0,
    },
  ],
} satisfies ComponentGates;

import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    { name: 'Avatar sm', selector: '[data-size="sm"]', height: 24, fontSize: 11, fontWeight: 600 },
    { name: 'Avatar md', selector: '[data-size="md"]', height: 28, fontSize: 12, fontWeight: 600 },
    { name: 'Avatar lg', selector: '[data-size="lg"]', height: 36, fontSize: 13, fontWeight: 600 },
  ],
  interactive: false,
  parityCells: '.specimen-cell',
} satisfies ComponentGates;

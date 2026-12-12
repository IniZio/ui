import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Badge chip',
      selector: '.os-badge',
      height: 20,
      fontSize: 12,
      lineHeight: 16,
      fontWeight: 510,
      border: 0,
      radius: 'control',
    },
    { name: 'Badge glyph', selector: '.os-badge > svg', height: 12 },
  ],
  parityCells: '.specimen-cell',
} satisfies ComponentGates;

import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Badge chip',
      selector: '.os-badge',
      height: 20,
      fontSize: 12,
      lineHeight: 16,
      fontWeight: 480,
      border: 0,
      radius: 'control',
      coarse: { height: 22, fontSize: 13, lineHeight: 18 },
    },
    { name: 'Badge glyph', selector: '.os-badge > svg', height: 12, coarse: { height: 14 } },
  ],
  parityCells: '.specimen-cell',
} satisfies ComponentGates;

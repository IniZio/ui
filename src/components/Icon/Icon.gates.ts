import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [{ name: 'Icon glyph', selector: '[data-glyph="bell"]', height: 14 }],
  interactive: false,
  parityCells: '.specimen-cell',
} satisfies ComponentGates;

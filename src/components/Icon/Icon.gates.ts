import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Icon glyph',
      selector: '.os-icon[data-glyph="bell"]:not(.specimen-zoom *)',
      height: 14,
      coarse: { height: 16 },
    },
  ],
  parityCells: '.specimen-cell',
} satisfies ComponentGates;

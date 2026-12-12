import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Priority bars',
      selector: '.os-priority:not([data-text])',
      height: 14,
      width: 14,
      coarse: { height: 16, width: 16 },
    },
    {
      name: 'Priority bars glyph',
      selector: '.os-priority > svg',
      height: 14,
      width: 14,
      coarse: { height: 16, width: 16 },
    },
    {
      name: 'Priority with text',
      selector: '.os-priority[data-text]',
      height: 18,
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 400,
      coarse: { fontSize: 15, height: 20, lineHeight: 20 },
    },
  ],
  parityCells: '.specimen-cell',
} satisfies ComponentGates;

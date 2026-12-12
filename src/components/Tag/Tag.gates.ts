import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Tag chip',
      selector: '.os-tag',
      height: 20,
      fontSize: 12,
      lineHeight: 16,
      fontWeight: 480,
      border: 0,
      radius: 'control',
    },
    { name: 'Tag dot', selector: '.os-tag-dot', height: 6, width: 6 },
    {
      name: 'Tag remove',
      selector: '.os-tag-remove',
      height: 16,
      width: 16,
      radius: 'mark',
    },
  ],
  states: ['hover', 'pressed', 'focus'],
  parityCells: '.specimen-cell',
} satisfies ComponentGates;

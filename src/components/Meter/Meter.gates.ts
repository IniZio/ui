import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Meter row',
      selector: '.os-meter',
      height: 18,
      fontSize: 13,
      lineHeight: 18,
    },
    {
      name: 'Meter track',
      selector: '.os-meter-bar',
      height: 6,
      border: 0,
      padding: 0,
    },
    {
      name: 'Meter value text',
      selector: '.os-meter-value',
      height: 18,
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 400,
    },
  ],
  parityCells: '.specimen-cell',
} satisfies ComponentGates;

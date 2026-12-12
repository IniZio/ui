import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Meter row',
      selector: '.os-meter',
      height: 16,
      fontSize: 12,
      lineHeight: 16,
      coarse: { height: 18, fontSize: 13, lineHeight: 18 },
    },
    {
      name: 'Meter track',
      selector: '.os-meter-bar',
      height: 5,
      border: 0,
      padding: 0,
    },
    {
      name: 'Meter value text',
      selector: '.os-meter-value',
      height: 16,
      fontSize: 12,
      lineHeight: 16,
      fontWeight: 400,
      coarse: { height: 18, fontSize: 13, lineHeight: 18 },
    },
    {
      name: 'Meter bad fill on a selected row keeps its tone',
      selector: '[data-selected] .os-meter-bar[data-tone="bad"]',
      color: 'bad',
    },
  ],
  parityCells: '.specimen-cell',
} satisfies ComponentGates;

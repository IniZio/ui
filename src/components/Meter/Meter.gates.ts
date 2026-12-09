import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Meter row',
      selector: '.os-meter',
      height: 20,
      fontSize: 14,
      lineHeight: 20,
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
      height: 20,
      fontSize: 14,
      lineHeight: 20,
      fontWeight: 400,
    },
    {
      name: 'Meter bad fill on a selected row keeps its tone',
      selector: '[data-selected] .os-meter-bar[data-tone="bad"]',
      color: 'bad',
    },
  ],
  parityCells: '.specimen-cell',
} satisfies ComponentGates;

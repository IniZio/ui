import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Separator line',
      selector: '.os-separator[data-orientation="horizontal"][data-rank="line"]',
      height: 1,
    },
    {
      name: 'Separator strong',
      selector: '.os-separator[data-orientation="horizontal"][data-rank="strong"]',
      height: 1,
    },
    {
      name: 'Separator rule',
      selector: '.os-separator[data-orientation="horizontal"][data-rank="rule"]',
      height: 1,
    },
    {
      name: 'Separator vertical',
      selector: '.os-separator[data-orientation="vertical"][data-rank="line"]',
      height: 28,
      coarse: { height: 36 },
    },
  ],
  parityCells: '.specimen-cell',
} satisfies ComponentGates;

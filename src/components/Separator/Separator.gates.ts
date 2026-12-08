import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Separator line',
      selector: '[data-orientation="horizontal"][data-rank="line"]',
      height: 1,
    },
    {
      name: 'Separator strong',
      selector: '[data-orientation="horizontal"][data-rank="strong"]',
      height: 1,
    },
    {
      name: 'Separator rule',
      selector: '[data-orientation="horizontal"][data-rank="rule"]',
      height: 2,
    },
    {
      name: 'Separator vertical',
      selector: '[data-orientation="vertical"][data-rank="line"]',
      height: 28,
    },
  ],
  interactive: false,
  parityCells: '.specimen-cell',
} satisfies ComponentGates;

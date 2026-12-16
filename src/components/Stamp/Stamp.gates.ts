import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Stamp md',
      selector: '.os-stamp:not([data-size])',
      height: 18,
      padding: { left: 4, right: 4 },
      fontSize: 11.5,
      lineHeight: 16,
      fontWeight: 500,
      radius: 'mark',
    },
    { name: 'Stamp sm', selector: '.os-stamp[data-size="sm"]', height: 16, fontSize: 11 },
    {
      name: 'Stamp neutral',
      selector: '.os-stamp[data-tone="neutral"]',
      color: 'ink',
      edge: 'line-field-hover',
    },
    {
      name: 'Stamp signal',
      selector: '.os-stamp[data-tone="signal"]',
      color: 'on-accent',
      background: 'accent-fill',
    },
  ],
  parityCells: '.specimen-cell',
} satisfies ComponentGates;

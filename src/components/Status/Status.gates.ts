import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Status text',
      selector: '.os-status[data-tone="ok"]',
      height: 20,
      fontSize: 14,
      lineHeight: 20,
    },
    { name: 'Status glyph', selector: '.os-status[data-tone="ok"] > svg', height: 14 },
    {
      name: 'Status bad mark on a selected row keeps its tone',
      selector: '[data-selected] .os-status[data-tone="bad"] > svg',
      color: 'bad',
    },
    {
      name: 'Status label on a selected row stays ink',
      selector: '[data-selected] .os-status[data-tone="bad"]',
      color: 'text',
    },
  ],
  parityCells: '.specimen-cell',
} satisfies ComponentGates;

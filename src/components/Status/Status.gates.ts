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
  ],
  parityCells: '.specimen-cell',
} satisfies ComponentGates;

import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Status text',
      selector: '.os-status[data-tone="ok"]',
      height: 18,
      fontSize: 13,
      lineHeight: 18,
    },
    { name: 'Status glyph', selector: '.os-status[data-tone="ok"] > svg', height: 14 },
  ],
  interactive: false,
  parityCells: '.specimen-cell',
} satisfies ComponentGates;

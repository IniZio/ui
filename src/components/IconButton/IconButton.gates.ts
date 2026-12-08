import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'IconButton md',
      selector: '[data-size="md"][data-state="rest"]',
      height: 28,
      border: 0,
      padding: 0,
      radius: 'control',
    },
    {
      name: 'IconButton sm',
      selector: '[data-size="sm"][data-state="rest"]',
      height: 26,
      border: 0,
      padding: 0,
      radius: 'control',
    },
    { name: 'IconButton glyph', selector: '[data-size="md"][data-state="rest"] svg', height: 14 },
  ],
} satisfies ComponentGates;

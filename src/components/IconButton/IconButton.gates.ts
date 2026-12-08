import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'IconButton md',
      selector: '.os-icon-button[data-size="md"][data-state="rest"]',
      height: 28,
      border: 0,
      padding: 0,
      radius: 'control',
    },
    {
      name: 'IconButton sm',
      selector: '.os-icon-button[data-size="sm"][data-state="rest"]',
      height: 26,
      border: 0,
      padding: 0,
      radius: 'control',
    },
    {
      name: 'IconButton glyph',
      selector: '.os-icon-button[data-size="md"][data-state="rest"] svg',
      height: 14,
    },
  ],
  states: ['hover', 'pressed', 'focus'],
} satisfies ComponentGates;

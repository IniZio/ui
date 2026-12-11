import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Button md',
      selector: '.os-button[data-variant="default"][data-size="md"][data-state="rest"]',
      height: 32,
      fontSize: 13,
      lineHeight: 20,
      fontWeight: 500,
      border: 0,
      radius: 'control',
    },
    {
      name: 'Button sm',
      selector: '.os-button[data-variant="default"][data-size="sm"][data-state="rest"]',
      height: 28,
      fontSize: 13,
      lineHeight: 20,
      fontWeight: 500,
      border: 0,
      radius: 'control',
    },
    {
      name: 'Button busy',
      selector: '.os-button[data-variant="default"][data-size="md"][data-state="busy"]',
      height: 32,
      fontSize: 13,
      lineHeight: 20,
      fontWeight: 500,
      border: 0,
      radius: 'control',
    },
    { name: 'Button busy glyph', selector: '.os-button[data-state="busy"] > svg', height: 16 },
  ],
  states: ['hover', 'pressed', 'focus'],
} satisfies ComponentGates;

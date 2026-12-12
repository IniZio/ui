import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Button md',
      selector: '.os-button[data-variant="default"][data-size="md"][data-state="rest"]',
      height: 28,
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 510,
      border: 0,
      radius: 'control',
    },
    {
      name: 'Button md side padding',
      selector:
        '.os-button[data-variant="default"][data-size="md"][data-state="rest"]:not([data-icon-only])',
      padding: { left: 10, right: 10 },
    },
    {
      name: 'Button sm',
      selector: '.os-button[data-variant="default"][data-size="sm"][data-state="rest"]',
      height: 24,
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 510,
      border: 0,
      radius: 'control',
    },
    {
      name: 'Button busy',
      selector: '.os-button[data-variant="default"][data-size="md"][data-state="busy"]',
      height: 28,
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 510,
      border: 0,
      radius: 'control',
    },
    { name: 'Button busy glyph', selector: '.os-button[data-state="busy"] > svg', height: 14 },
  ],
  states: ['hover', 'pressed', 'focus'],
} satisfies ComponentGates;

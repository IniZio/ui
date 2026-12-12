import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Button collapsed to its glyph on a phone',
      selector: '.os-button[data-collapse]',
      width: 36,
      height: 36,
      padding: 0,
      at: ['phone'],
    },
    {
      name: 'Button md',
      selector: '.os-button[data-variant="default"][data-size="md"][data-state="rest"]',
      height: 28,
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 480,
      border: 0,
      radius: 'control',
      coarse: { height: 36, fontSize: 15, lineHeight: 20 },
    },
    {
      name: 'Button md side padding',
      selector:
        '.os-button[data-variant="default"][data-size="md"][data-state="rest"]:not([data-icon-only])',
      padding: { left: 10, right: 10 },
      coarse: { padding: { left: 12, right: 12 } },
    },
    {
      name: 'Button sm',
      selector: '.os-button[data-variant="default"][data-size="sm"][data-state="rest"]',
      height: 24,
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 480,
      border: 0,
      radius: 'control',
      coarse: { height: 36, fontSize: 15, lineHeight: 20 },
    },
    {
      name: 'Button busy',
      selector: '.os-button[data-variant="default"][data-size="md"][data-state="busy"]',
      height: 28,
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 480,
      border: 0,
      radius: 'control',
      coarse: { height: 36, fontSize: 15, lineHeight: 20 },
    },
    {
      name: 'Button busy glyph',
      selector: '.os-button[data-state="busy"] > svg',
      height: 14,
      coarse: { height: 16 },
    },
  ],
  states: ['hover', 'pressed', 'focus'],
} satisfies ComponentGates;

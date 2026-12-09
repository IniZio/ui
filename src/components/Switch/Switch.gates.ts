import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Switch row',
      selector: 'label.os-switch:has([data-state="rest"])',
      height: 32,
      fontSize: 14,
      lineHeight: 20,
      fontWeight: 400,
    },
    {
      name: 'Switch track',
      selector: 'input.os-switch-input[data-state="rest"]',
      height: 18,
      border: 0,
    },
  ],
  states: ['hover', 'pressed', 'focus'],
} satisfies ComponentGates;

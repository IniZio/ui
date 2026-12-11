import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Switch row',
      selector: 'label.os-switch:not([data-description]):has([data-state="rest"])',
      height: 32,
      fontSize: 13,
      lineHeight: 20,
      fontWeight: 400,
    },
    {
      name: 'Switch row with a description',
      selector: 'label.os-switch[data-description]:has([data-state="rest"])',
      height: 48,
      padding: { top: 6, bottom: 6 },
    },
    {
      name: 'Switch description',
      selector: '.os-switch-description',
      fontSize: 12,
      lineHeight: 16,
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

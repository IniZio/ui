import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Switch row',
      selector: 'label.os-switch:not([data-description]):has([data-state="rest"])',
      height: 28,
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 400,
    },
    {
      name: 'Switch row with a description',
      selector: 'label.os-switch[data-description]:has([data-state="rest"])',
      height: 36,
      padding: { top: 0, bottom: 0 },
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
      height: 16,
      border: 0,
      width: 28,
    },
  ],
  states: ['hover', 'pressed', 'focus'],
} satisfies ComponentGates;

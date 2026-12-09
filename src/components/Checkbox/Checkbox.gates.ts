import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Checkbox row',
      selector: 'label.os-checkbox:not([data-description]):has([data-state="rest"])',
      height: 32,
      fontSize: 14,
      lineHeight: 20,
      fontWeight: 400,
    },
    {
      name: 'Checkbox row with a description',
      selector: 'label.os-checkbox[data-description]:has([data-state="rest"])',
      height: 48,
      padding: { top: 6, bottom: 6 },
    },
    {
      name: 'Checkbox description',
      selector: '.os-checkbox-description',
      fontSize: 12,
      lineHeight: 16,
    },
    {
      name: 'Checkbox box',
      selector: 'input.os-checkbox-input[data-state="rest"]',
      height: 16,
      border: 1,
      radius: 'check',
    },
  ],
  states: ['hover', 'pressed', 'focus'],
} satisfies ComponentGates;

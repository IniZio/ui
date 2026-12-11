import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Checkbox row',
      selector: 'label.os-checkbox:not([data-description]):has([data-state="rest"])',
      height: 20,
      fontSize: 13,
      lineHeight: 20,
      fontWeight: 400,
    },
    {
      name: 'Checkbox row with a description',
      selector: 'label.os-checkbox[data-description]:has([data-state="rest"])',
      height: 40,
      padding: { top: 0, bottom: 0 },
    },
    {
      name: 'Checkbox description',
      selector: '.os-checkbox-description',
      fontSize: 12,
      lineHeight: 18,
    },
    {
      name: 'Checkbox box',
      selector: 'input.os-checkbox-input[data-state="rest"]',
      height: 16,
      border: 0,
      radius: 'check',
    },
  ],
  states: ['hover', 'pressed', 'focus'],
} satisfies ComponentGates;

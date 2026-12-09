import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Checkbox row',
      selector: 'label.os-checkbox:has([data-state="rest"])',
      height: 32,
      fontSize: 14,
      lineHeight: 20,
      fontWeight: 400,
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

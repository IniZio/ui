import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Checkbox row',
      selector: 'label.os-checkbox:not([data-description]):has([data-state="rest"])',
      height: 18,
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 400,
      coarse: { height: 20, fontSize: 15, lineHeight: 20 },
    },
    {
      name: 'Checkbox row with a description',
      selector: 'label.os-checkbox[data-description]:has([data-state="rest"])',
      height: 36,
      padding: { top: 0, bottom: 0 },
      coarse: { height: 40 },
    },
    {
      name: 'Checkbox description',
      selector: '.os-checkbox-description',
      fontSize: 12,
      lineHeight: 16,
      coarse: { fontSize: 13, lineHeight: 18 },
    },
    {
      name: 'Checkbox tick',
      selector: '.os-checkbox-tick > svg',
      height: 10,
      coarse: { height: 12 },
    },
    {
      name: 'Checkbox box',
      selector: 'input.os-checkbox-input[data-state="rest"]',
      height: 14,
      border: 0,
      radius: 'check',
      coarse: { height: 18 },
    },
  ],
  states: ['hover', 'pressed', 'focus'],
} satisfies ComponentGates;

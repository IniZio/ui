import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Textarea',
      selector: '.os-textarea[data-state="rest"]',
      fontSize: 13,
      lineHeight: 18,
      border: 1,
      padding: { top: 4, bottom: 4 },
      radius: 'control',
    },
  ],
  states: ['hover', 'focus'],
} satisfies ComponentGates;

import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Textarea',
      selector: '.os-textarea[data-state="rest"]',
      fontSize: 14,
      lineHeight: 20,
      border: 1,
      padding: { top: 5, bottom: 5 },
      radius: 'control',
    },
  ],
  states: ['hover', 'focus'],
} satisfies ComponentGates;

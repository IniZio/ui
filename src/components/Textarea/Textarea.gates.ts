import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Textarea',
      selector: '.os-textarea[data-state="rest"]',
      fontSize: 13,
      lineHeight: 20,
      border: 0,
      padding: { top: 6, bottom: 6 },
      radius: 'control',
      coarse: { fontSize: 16 },
    },
  ],
  states: ['hover', 'focus'],
} satisfies ComponentGates;

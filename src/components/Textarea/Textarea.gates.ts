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
    {
      name: 'Textarea bare',
      selector: '.os-textarea[data-bare][data-state="rest"]',
      fontSize: 13,
      lineHeight: 20,
      border: 0,
      padding: { top: 6, bottom: 6 },
      radius: 'control',
      coarse: { fontSize: 16 },
    },
    {
      name: 'Textarea bare invalid edge',
      selector: '.os-textarea[data-bare][data-state="invalid"]',
      edge: 'bad',
    },
    {
      name: 'Textarea disabled',
      selector: '.os-textarea[data-state="disabled"]',
      color: 'disabled',
    },
    {
      name: 'Textarea invalid edge',
      selector: '.os-textarea[data-state="invalid"]',
      edge: 'bad',
    },
  ],
  states: ['hover', 'focus'],
} satisfies ComponentGates;

import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'InputGroup md',
      selector: '.os-input-group[data-size="md"]:has([data-state="rest"])',
      height: 32,
      border: 1,
      padding: { top: 0, bottom: 0 },
      radius: 'control',
    },
    {
      name: 'InputGroup sm',
      selector: '.os-input-group[data-size="sm"]:has([data-state="rest"])',
      height: 28,
      border: 1,
      padding: { top: 0, bottom: 0 },
      radius: 'control',
    },
    {
      name: 'InputGroup text',
      selector: '.os-input-group-control[data-state="rest"]',
      fontSize: 14,
      lineHeight: 20,
    },
  ],
  states: ['hover', 'focus'],
} satisfies ComponentGates;

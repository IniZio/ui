import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'InputGroup md',
      selector: '.os-input-group[data-size="md"]:has([data-state="rest"])',
      height: 32,
      border: 0,
      padding: { top: 0, bottom: 0 },
      radius: 'control',
      coarse: { height: 44 },
    },
    {
      name: 'InputGroup sm',
      selector: '.os-input-group[data-size="sm"]:has([data-state="rest"])',
      height: 28,
      border: 0,
      padding: { top: 0, bottom: 0 },
      radius: 'control',
      coarse: { height: 44 },
    },
    {
      name: 'InputGroup text',
      selector: '.os-input-group-control[data-state="rest"]',
      fontSize: 13,
      lineHeight: 18,
      coarse: { fontSize: 16, lineHeight: 20 },
    },
    {
      name: 'InputGroup disabled',
      selector: '.os-input-group[data-disabled]',
      color: 'disabled',
    },
    {
      name: 'InputGroup disabled control',
      selector: '.os-input-group-control:disabled',
      color: 'disabled',
    },
  ],
  states: ['hover', 'focus'],
} satisfies ComponentGates;

import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Input md',
      selector: '.os-input[data-size="md"][data-state="rest"]',
      height: 32,
      fontSize: 13,
      lineHeight: 18,
      border: 0,
      padding: { top: 0, bottom: 0 },
      radius: 'control',
      coarse: { height: 44, fontSize: 16, lineHeight: 20 },
    },
    {
      name: 'Input sm',
      selector: '.os-input[data-size="sm"][data-state="rest"]',
      height: 28,
      fontSize: 13,
      lineHeight: 18,
      border: 0,
      padding: { top: 0, bottom: 0 },
      radius: 'control',
      coarse: { height: 44, fontSize: 16, lineHeight: 20 },
    },
    {
      name: 'Input disabled',
      selector: '.os-input[data-state="disabled"]',
      color: 'disabled',
    },
    {
      name: 'Input invalid edge',
      selector: '.os-input[data-state="invalid"]',
      edge: 'bad',
    },
  ],
  states: ['hover', 'focus'],
} satisfies ComponentGates;

import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Pager label',
      selector: '.os-pager > span',
      fontSize: 13,
      lineHeight: 20,
    },
    {
      name: 'Pager button',
      selector: '.os-pager > button',
      height: 28,
      fontSize: 13,
      lineHeight: 20,
      fontWeight: 500,
      border: 0,
      radius: 'control',
    },
  ],
} satisfies ComponentGates;

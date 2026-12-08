import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Pager label',
      selector: '.os-pager > span',
      fontSize: 12,
      lineHeight: 16,
    },
    {
      name: 'Pager button',
      selector: '.os-pager > button',
      height: 26,
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 500,
      border: 1,
      radius: 'control',
    },
  ],
  interactive: false,
} satisfies ComponentGates;

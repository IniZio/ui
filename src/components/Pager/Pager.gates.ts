import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Pager label',
      selector: '.os-pager > span',
      fontSize: 12,
      lineHeight: 16,
      coarse: { fontSize: 13, lineHeight: 18 },
    },
    {
      name: 'Pager button',
      selector: '.os-pager > button',
      height: 24,
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 480,
      border: 0,
      radius: 'control',
      coarse: { height: 36, fontSize: 15, lineHeight: 20 },
    },
  ],
} satisfies ComponentGates;

import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'PageHead title',
      selector: '.os-page-head-title',
      height: 32,
      fontSize: 28,
      lineHeight: 32,
      fontWeight: 600,
    },
    {
      name: 'PageHead subtitle',
      selector: '.os-page-head-subtitle',
      height: 18,
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 400,
    },
  ],
  interactive: false,
} satisfies ComponentGates;

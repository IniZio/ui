import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'VisuallyHidden takes one pixel',
      selector: '.os-visually-hidden',
      height: 1,
    },
  ],
  slots: ['.os-visually-hidden'],
} satisfies ComponentGates;

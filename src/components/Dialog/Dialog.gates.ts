import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Dialog popup',
      selector: '[role="dialog"]',
      padding: 16,
      border: 0,
      radius: 'float',
    },
  ],
  reactOnly: 'plain-HTML behaviour contract for overlays is undecided',
} satisfies ComponentGates;

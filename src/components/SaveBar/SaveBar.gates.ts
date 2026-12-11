import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'SaveBar sheet',
      selector: '.os-save-bar',
      height: 50,
      border: 1,
      padding: { top: 8, bottom: 8 },
      radius: 'sheet',
    },
    {
      name: 'SaveBar message',
      selector: '.os-save-bar-message',
      fontSize: 14,
      lineHeight: 20,
    },
  ],
} satisfies ComponentGates;

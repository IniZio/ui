import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'SaveBar sheet',
      selector: '.os-save-bar',
      height: 48,
      border: 0,
      padding: { top: 8, bottom: 8 },
      radius: 'pane',
    },
    {
      name: 'SaveBar message',
      selector: '.os-save-bar-message',
      fontSize: 13,
      lineHeight: 20,
    },
  ],
} satisfies ComponentGates;

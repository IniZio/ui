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
      coarse: { height: 52 },
      phone: { height: 56, padding: { top: 8, bottom: 8 }, radius: 'modal' },
    },
    {
      name: 'SaveBar message',
      selector: '.os-save-bar-message',
      fontSize: 13,
      lineHeight: 18,
      coarse: { fontSize: 15, lineHeight: 20 },
    },
  ],
} satisfies ComponentGates;

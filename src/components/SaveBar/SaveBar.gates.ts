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
      coarse: { height: 56 },
      phone: { width: 390, height: 56, padding: { top: 8, bottom: 8 }, radius: 'modal' },
    },
    {
      name: 'SaveBar selection fits its content, 360 wide at least, and spans the width on a phone',
      selector: '.os-save-bar[data-variant="selection"]',
      width: 360,
      phone: { width: 390 },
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

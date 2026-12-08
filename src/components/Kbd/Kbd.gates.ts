import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Kbd alone',
      selector: '[data-variant="auto"]',
      height: 18,
      fontSize: 12,
      lineHeight: 16,
      fontWeight: 400,
      border: 1,
    },
    {
      name: 'Kbd plain',
      selector: '[data-variant="plain"]',
      fontSize: 12,
      lineHeight: 16,
      fontWeight: 400,
      border: 0,
      padding: 0,
    },
    {
      name: 'Kbd in a menu',
      selector: '[role="menu"] [data-variant="auto"]',
      fontSize: 12,
      lineHeight: 16,
      border: 0,
      padding: 0,
    },
  ],
  interactive: false,
  parityCells: '.specimen-cell',
} satisfies ComponentGates;

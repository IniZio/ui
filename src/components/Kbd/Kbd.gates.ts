import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Kbd alone',
      selector: '.os-kbd[data-variant="auto"]:not([role="menu"] *)',
      height: 18,
      fontSize: 12,
      lineHeight: 12,
      fontWeight: 450,
      border: 0,
    },
    {
      name: 'Kbd plain',
      selector: '.os-kbd[data-variant="plain"]',
      fontSize: 12,
      lineHeight: 12,
      fontWeight: 450,
      border: 0,
      padding: 0,
    },
    {
      name: 'Kbd in a menu',
      selector: '[role="menu"] .os-kbd[data-variant="auto"]',
      fontSize: 11,
      lineHeight: 11,
      border: 0,
      padding: { top: 0, right: 4, bottom: 0, left: 4 },
      height: 18,
    },
  ],
  parityCells: '.specimen-cell',
} satisfies ComponentGates;

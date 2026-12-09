import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Kbd alone',
      selector: '.os-kbd[data-variant="auto"]:not([role="menu"] *)',
      height: 20,
      fontSize: 12,
      lineHeight: 16,
      fontWeight: 400,
      border: 1,
    },
    {
      name: 'Kbd plain',
      selector: '.os-kbd[data-variant="plain"]',
      fontSize: 12,
      lineHeight: 16,
      fontWeight: 400,
      border: 0,
      padding: 0,
    },
    {
      name: 'Kbd in a menu',
      selector: '[role="menu"] .os-kbd[data-variant="auto"]',
      fontSize: 12,
      lineHeight: 16,
      border: 0,
      padding: 0,
    },
  ],
  parityCells: '.specimen-cell',
} satisfies ComponentGates;

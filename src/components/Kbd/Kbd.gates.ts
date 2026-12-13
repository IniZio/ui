import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Kbd alone',
      selector: '.os-kbd[data-variant="auto"]:not([role="menu"] *)',
      height: 18,
      fontSize: 12,
      lineHeight: 12,
      fontWeight: 400,
      border: 0,
      coarse: { fontSize: 13, lineHeight: 13 },
    },
    {
      name: 'Kbd plain',
      selector: '.os-kbd[data-variant="plain"]',
      fontSize: 12,
      lineHeight: 12,
      fontWeight: 400,
      border: 0,
      padding: 0,
      coarse: { fontSize: 13, lineHeight: 13 },
    },
    {
      name: 'Kbd in a menu',
      selector: '[role="menu"] .os-kbd[data-variant="auto"]',
      fontSize: 12,
      lineHeight: 12,
      border: 0,
      padding: { top: 0, right: 2, bottom: 0, left: 2 },
      height: 18,
      coarse: { height: 0, fontSize: 13, lineHeight: 13 },
    },
  ],
  parityCells: '.specimen-cell',
  hitAreaExceptions: [
    {
      selector: '.specimen-menu-item',
      reason:
        'Story scaffolding that stands in for a menu row around the key. Menu measures its own items.',
    },
  ],
} satisfies ComponentGates;

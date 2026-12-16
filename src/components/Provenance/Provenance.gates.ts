import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Provenance line',
      selector: '.os-provenance',
      fontSize: 12,
      lineHeight: 16,
      color: 'muted',
      coarse: { fontSize: 13, lineHeight: 18 },
    },
    {
      name: 'Provenance source',
      selector: '.os-provenance-source',
      fontSize: 12,
      color: 'muted',
      coarse: { fontSize: 13 },
    },
    { name: 'Provenance dot', selector: '.os-provenance-sep', color: 'faint' },
  ],
  hitAreaExceptions: [
    { selector: '.os-provenance-source', reason: 'A link inside a muted line of text.' },
  ],
  parityCells: '.specimen-cell',
} satisfies ComponentGates;

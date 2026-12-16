import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'LinkChip',
      selector: '.os-link-chip',
      height: 36,
      padding: { right: 12 },
      radius: 'control',
      fontSize: 13,
      lineHeight: 18,
      coarse: { height: 44, padding: { right: 12 }, fontSize: 15, lineHeight: 20 },
    },
    {
      name: 'LinkChip label',
      selector: '.os-link-chip-label',
      fontWeight: 480,
      color: 'text',
    },
    {
      name: 'LinkChip meta',
      selector: '.os-link-chip-meta',
      fontSize: 12,
      lineHeight: 16,
      color: 'muted',
      coarse: { fontSize: 13, lineHeight: 18 },
    },
  ],
  states: ['hover', 'focus'],
} satisfies ComponentGates;

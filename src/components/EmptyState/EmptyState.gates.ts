import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'EmptyState title',
      selector: '.os-empty-state-title',
      fontSize: 13,
      lineHeight: 20,
      fontWeight: 560,
      coarse: { fontSize: 15 },
    },
    {
      name: 'EmptyState text',
      selector: '.os-empty-state-text',
      fontSize: 13,
      lineHeight: 20,
      coarse: { fontSize: 15 },
    },
    {
      name: 'EmptyState glyph',
      selector: '.os-empty-state > svg',
      height: 20,
      coarse: { height: 22 },
    },
  ],
  slots: ['.os-empty-state-text', '.os-empty-state-action'],
} satisfies ComponentGates;

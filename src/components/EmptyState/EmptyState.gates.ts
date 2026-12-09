import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'EmptyState title',
      selector: '.os-empty-state-title',
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 500,
    },
    { name: 'EmptyState text', selector: '.os-empty-state-text', fontSize: 13, lineHeight: 18 },
    { name: 'EmptyState glyph', selector: '.os-empty-state > svg', height: 14 },
  ],
  slots: ['.os-empty-state-text', '.os-empty-state-action'],
} satisfies ComponentGates;

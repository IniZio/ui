import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'ErrorState title',
      selector: '.os-error-state-title',
      fontSize: 13,
      lineHeight: 20,
      fontWeight: 560,
      coarse: { fontSize: 15 },
    },
    {
      name: 'ErrorState text',
      selector: '.os-error-state-text',
      fontSize: 13,
      lineHeight: 20,
      coarse: { fontSize: 15 },
    },
    {
      name: 'ErrorState glyph',
      selector: '.os-error-state > svg',
      height: 20,
      coarse: { height: 22 },
    },
    {
      name: 'ErrorState detail',
      selector: '.os-error-state-detail',
      fontSize: 12,
      lineHeight: 16,
      coarse: { fontSize: 13, lineHeight: 18 },
    },
    {
      name: 'ErrorState retry',
      selector: '.os-error-state-action > button',
      height: 28,
      coarse: { height: 36 },
    },
  ],
  slots: ['.os-error-state-text', '.os-error-state-action'],
} satisfies ComponentGates;

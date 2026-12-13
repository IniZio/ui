import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Badge chip',
      selector: '.os-badge',
      height: 20,
      fontSize: 12,
      lineHeight: 16,
      fontWeight: 480,
      border: 0,
      radius: 'control',
      coarse: { height: 22, fontSize: 13, lineHeight: 18 },
    },
    { name: 'Badge glyph', selector: '.os-badge > svg', height: 12, coarse: { height: 14 } },
    {
      name: 'Badge neutral label',
      selector: '.os-badge[data-tone="neutral"]',
      color: 'text',
    },
    {
      name: 'Badge neutral glyph',
      selector: '.os-badge[data-tone="neutral"] > svg',
      color: 'muted',
    },
    {
      name: 'Badge accent label',
      selector: '.os-badge[data-tone="accent"]',
      color: 'on-selected',
    },
    {
      name: 'Badge accent glyph',
      selector: '.os-badge[data-tone="accent"] > svg',
      color: 'on-selected',
    },
    {
      name: 'Badge ok glyph',
      selector: '.os-badge[data-tone="ok"] > svg',
      color: 'ok',
    },
    {
      name: 'Badge warn glyph',
      selector: '.os-badge[data-tone="warn"] > svg',
      color: 'warn',
    },
    {
      name: 'Badge bad glyph',
      selector: '.os-badge[data-tone="bad"] > svg',
      color: 'bad',
    },
    {
      name: 'Badge info glyph',
      selector: '.os-badge[data-tone="info"] > svg',
      color: 'info',
    },
  ],
  parityCells: '.specimen-cell',
} satisfies ComponentGates;

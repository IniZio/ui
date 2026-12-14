import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Tile',
      selector: '.os-tile',
      padding: 8,
      border: 0,
      radius: 'sheet',
      fontSize: 13,
      lineHeight: 20,
      coarse: { fontSize: 15, lineHeight: 20 },
    },
    {
      name: 'Tile thumbnail frame',
      selector: '.os-tile-frame',
      border: 0,
      radius: 'control',
      background: 'bg',
    },
    {
      name: 'Tile name',
      selector: '.os-tile-name',
      fontSize: 13,
      lineHeight: 20,
      fontWeight: 480,
      color: 'text',
      coarse: { fontSize: 15, lineHeight: 20 },
    },
    {
      name: 'Tile meta',
      selector: '.os-tile-meta',
      fontSize: 12,
      lineHeight: 16,
      fontWeight: 400,
      color: 'muted',
      coarse: { fontSize: 13, lineHeight: 18 },
    },
    {
      name: 'Tile glyph',
      selector: '.os-tile-glyph',
      color: 'muted',
    },
    {
      name: 'Tile selected fill',
      selector: '.os-tile[data-selected]:not([data-state])',
      background: 'selected',
      edge: 'selected-line',
    },
    {
      name: 'Tile grid',
      selector: '.os-tile-grid',
      padding: 0,
      border: 0,
    },
  ],
  states: ['hover', 'pressed'],
  slots: ['.os-tile-frame', '.os-tile-glyph', '.os-tile-name', '.os-tile-meta', '.os-tile-actions'],
} satisfies ComponentGates;

import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Separator line',
      selector: '.os-separator[data-orientation="horizontal"][data-rank="line"]',
      height: 1,
    },
    {
      name: 'Separator strong',
      selector: '.os-separator[data-orientation="horizontal"][data-rank="strong"]',
      height: 1,
    },
    {
      name: 'Separator rule',
      selector: '.os-separator[data-orientation="horizontal"][data-rank="rule"]',
      height: 1,
    },
    {
      name: 'Separator vertical',
      selector: '.os-separator[data-orientation="vertical"][data-rank="line"]',
      height: 28,
      coarse: { height: 36 },
    },
    {
      name: 'Separator handle: an 8px grip at every pointer, its 44px tap square a pseudo-element',
      selector: '.os-separator-handle[data-orientation="vertical"]',
      width: 8,
      coarse: { width: 8 },
    },
    {
      name: 'Separator handle line',
      selector: '.os-separator-handle > .os-separator',
      width: 1,
    },
  ],
  align: [
    {
      name: 'Separator handle grip line centred in its handle',
      check: 'centred',
      control: '.os-separator-handle[data-orientation="vertical"]',
      glyph: '.os-separator',
      hairlines: true,
    },
  ],
  states: ['focus'],
  parityCells: '.specimen-cell',
} satisfies ComponentGates;

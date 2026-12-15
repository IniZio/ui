import type { ComponentGates } from '../../../gates/density.ts';

export default {
  // Rows inside a closed branch are not rendered, so they have no size to measure.
  density: [
    {
      name: 'Tree inset',
      selector: '.os-tree',
      padding: { left: 8, right: 8 },
    },
    {
      name: 'Tree row',
      selector: '.os-tree-row:not([aria-expanded="false"] *)',
      height: 28,
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 400,
      border: 0,
      radius: 'control',
      coarse: { height: 40, fontSize: 15, lineHeight: 20 },
    },
    {
      name: 'Tree row level 1 indent',
      selector: '.os-tree-item[aria-level="1"] > .os-tree-row',
      padding: { left: 6, right: 6 },
    },
    {
      name: 'Tree row level 2 indent',
      selector: '.os-tree-item[aria-level="2"] > .os-tree-row',
      padding: { left: 28, right: 6 },
      coarse: { padding: { left: 32, right: 6 } },
    },
    {
      name: 'Tree row level 3 indent',
      selector: '.os-tree-item[aria-level="3"] > .os-tree-row',
      padding: { left: 50, right: 6 },
      coarse: { padding: { left: 58, right: 6 } },
    },
    {
      name: 'Tree chevron',
      selector: '.os-tree-chevron:not([aria-expanded="false"] *)',
      width: 14,
      height: 14,
      color: 'icon',
      coarse: { width: 18, height: 18 },
    },
    {
      name: 'Tree glyph',
      selector: '.os-tree-row:not([aria-expanded="false"] *) > svg.os-icon',
      width: 14,
      height: 14,
      coarse: { width: 18, height: 18 },
    },
    {
      name: 'Tree selected row',
      selector: '.os-tree-item[aria-selected="true"] > .os-tree-row',
      height: 28,
      background: 'nav-current',
      coarse: { height: 40 },
    },
  ],
  align: [
    {
      name: 'Tree chevron glyph centred',
      check: 'centred',
      control: '.os-tree-item[aria-expanded] > .os-tree-row > .os-tree-chevron',
    },
    {
      name: 'Tree chevron on its label',
      check: 'on-text',
      row: '.os-tree-item[aria-expanded] > .os-tree-row',
      mark: ':scope > .os-tree-chevron svg.os-icon',
      label: ':scope > .os-tree-text',
    },
    {
      name: 'Tree glyph on its label',
      check: 'on-text',
      row: '.os-tree-row:has(> svg.os-icon)',
      mark: ':scope > svg.os-icon',
      label: ':scope > .os-tree-text',
    },
  ],
  states: ['hover', 'pressed', 'focus'],
} satisfies ComponentGates;

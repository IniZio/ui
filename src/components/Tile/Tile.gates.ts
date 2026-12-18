import type { ComponentGates } from '../../../gates/density.ts';

/** A selectable tile by its name and meta. Its name also holds its actions button's, as a grid cell's does. */
const cell = (name: string, meta: string) => ({
  role: 'gridcell' as const,
  name: `${name} ${meta} Actions for ${name}`,
});
const BRIEF = cell('Brief', 'v1 · 1h ago');
const WIREFRAMES = cell('Wireframes', 'v4 · 2h ago');
const SELECTED = cell('Ledger notes', 'v7 · Just now');
const LAUNCH = cell('Launch plan', 'v2 · Mon');
const RETRO = cell('Retro', 'v3 · Dec 1');
const SPEC = cell('Spec', 'v1 · 1h ago');
const PLAN = cell('Plan', 'v4 · 2h ago');
const CHECKOUT = cell(
  'Checkout flow regression across every supported browser',
  'v12 · 3 days ago',
);

export default {
  density: [
    {
      name: 'Tile',
      selector: '.os-tile',
      padding: 8,
      border: 0,
      radius: 'pane',
      fontSize: 13,
      lineHeight: 20,
      coarse: { fontSize: 15, lineHeight: 20 },
    },
    {
      name: 'Tile thumbnail frame',
      selector: '.os-tile:not([data-bare]) .os-tile-frame',
      border: 0,
      radius: 'mark',
      background: 'bg',
    },
    {
      name: 'Tile bare frame',
      selector: '.os-tile[data-bare] .os-tile-frame',
      border: 0,
      radius: 'mark',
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
      name: 'Tile name link: the name line, no shorter than it, in the name colour',
      selector: '.os-tile-name-link',
      height: 20,
      fontSize: 13,
      lineHeight: 20,
      fontWeight: 480,
      color: 'text',
      coarse: { fontSize: 15, lineHeight: 20 },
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
    },
    {
      name: 'Tile grid',
      selector: '.os-tile-grid',
      padding: 0,
      border: 0,
    },
    {
      name: 'Tile option selected fill',
      selector: '.os-tile-grid[data-selectable] .os-tile[aria-selected="true"]:not([data-state])',
      background: 'selected',
    },
    {
      name: 'Tile option at rest',
      selector: '.os-tile-grid[data-selectable] .os-tile[aria-selected="false"]:not([data-state])',
      padding: 8,
      radius: 'pane',
    },
  ],
  align: [
    {
      name: 'Tile glyph centred in its thumbnail',
      check: 'centred',
      control: '.os-tile-frame:has(> .os-icon)',
    },
    {
      name: 'Tile glyph on its name',
      check: 'on-text',
      row: '.os-tile-label:has(> .os-tile-glyph)',
      mark: '.os-tile-glyph svg.os-icon',
      label: '.os-tile-name',
    },
    {
      name: 'Tile actions on its name',
      check: 'on-text',
      row: '.os-tile-label:has(> .os-tile-actions)',
      mark: '.os-tile-actions .os-icon-button',
      label: '.os-tile-name',
    },
    {
      name: 'Tile action glyph centred',
      check: 'centred',
      control: '.os-tile-actions .os-icon-button',
    },
  ],
  keyboard: [
    {
      name: 'Tab reaches the selected tile, the one tab stop of every group in the selection',
      do: [{ focus: BRIEF }, { press: 'Shift+Tab' }, { press: 'Tab' }],
      expect: { focused: SELECTED },
    },
    {
      name: 'ArrowRight moves to the next tile in reading order, into the next group',
      do: [{ focus: SELECTED }, { press: 'ArrowRight' }],
      expect: { focused: LAUNCH },
    },
    {
      name: 'Home moves to the first tile',
      do: [{ press: 'Home' }],
      expect: { focused: BRIEF },
    },
    {
      name: 'End moves to the last tile',
      do: [{ press: 'End' }],
      expect: { focused: RETRO },
    },
    {
      name: 'ArrowLeft moves back a tile, and Escape leaves focus there',
      do: [{ press: 'ArrowLeft' }, { press: 'Escape' }],
      expect: { focused: LAUNCH },
    },
    {
      name: "ArrowDown from a group's last row goes to the nearest column of the next group",
      do: [{ focus: SELECTED }, { press: 'ArrowDown' }],
      expect: { focused: RETRO },
    },
    {
      name: 'ArrowUp from a group goes to the nearest column of the group above',
      do: [{ press: 'ArrowUp' }],
      expect: { focused: WIREFRAMES },
    },
    {
      name: 'Tab leaves the tiles, past their actions buttons',
      do: [{ press: 'Tab' }],
      expect: { focused: { role: 'button', name: 'Collapse Earlier' } },
    },
    {
      name: 'A tile with no href has no link in it',
      expect: { hidden: { role: 'link', name: 'Rest' } },
    },
    {
      name: 'A name with an href is a link no shorter than the name line',
      expect: { height: { of: { role: 'link', name: 'Spec' }, min: 20 } },
    },
    {
      name: 'A click on a name follows its link',
      do: [{ click: { role: 'link', name: 'Spec' } }],
      expect: { hash: '#spec' },
    },
    {
      name: 'A click on a name leaves the selected tile selected',
      expect: { shown: { ...PLAN, selected: true } },
    },
    {
      name: 'A click on a name does not select its tile',
      expect: { shown: { ...SPEC, selected: false } },
    },
    {
      name: 'A click on a frame does not follow the link',
      do: [{ click: CHECKOUT }],
      expect: { hash: '#spec' },
    },
    {
      name: 'A click on a frame selects the tile',
      expect: { shown: { ...CHECKOUT, selected: true } },
    },
  ],
  hitAreaExceptions: [
    {
      selector: '.os-tile-name-link',
      reason:
        'The name line of a tile that selects. The link is the name alone, so a press anywhere else on the tile keeps selecting it.',
    },
  ],
  states: ['hover', 'pressed', 'focus'],
  slots: ['.os-tile-frame', '.os-tile-glyph', '.os-tile-name', '.os-tile-meta', '.os-tile-actions'],
} satisfies ComponentGates;

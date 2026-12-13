import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Tag chip',
      selector: '.os-tag:not([data-form="glyph"])',
      height: 20,
      fontSize: 12,
      lineHeight: 16,
      fontWeight: 480,
      border: 0,
      radius: 'control',
      coarse: { fontSize: 13, height: 22, lineHeight: 18 },
    },
    {
      name: 'Tag glyph chip',
      selector: '.os-tag[data-form="glyph"]:not(:has(.os-tag-remove))',
      height: 20,
      fontSize: 12,
      lineHeight: 16,
      fontWeight: 400,
      padding: { left: 5, right: 6 },
      border: 0,
      radius: 'control',
      coarse: { fontSize: 13, height: 22, lineHeight: 18 },
    },
    {
      name: 'Tag glyph chip with remove',
      selector: '.os-tag[data-form="glyph"]:has(.os-tag-remove)',
      height: 20,
      padding: { left: 5, right: 2 },
      radius: 'control',
      coarse: { height: 22 },
    },
    { name: 'Tag glyph', selector: '.os-tag[data-form="glyph"] > .os-icon', height: 12, width: 12 },
    { name: 'Tag dot', selector: '.os-tag-dot', height: 6, width: 6 },
    {
      name: 'Tag remove',
      selector: '.os-tag-remove',
      height: 16,
      width: 16,
      radius: 'mark',
    },
    {
      name: 'Tag neutral dot',
      selector: '.os-tag[data-hue="neutral"] .os-tag-dot',
      background: 'faint',
    },
    {
      name: 'Tag red dot',
      selector: '.os-tag[data-hue="red"] .os-tag-dot',
      background: 'bad',
    },
    {
      name: 'Tag amber dot',
      selector: '.os-tag[data-hue="amber"] .os-tag-dot',
      background: 'warn',
    },
    {
      name: 'Tag green dot',
      selector: '.os-tag[data-hue="green"] .os-tag-dot',
      background: 'ok',
    },
    {
      name: 'Tag blue dot',
      selector: '.os-tag[data-hue="blue"] .os-tag-dot',
      background: 'info',
    },
    {
      name: 'Tag purple dot',
      selector: '.os-tag[data-hue="purple"] .os-tag-dot',
      background: 'purple',
    },
    {
      name: 'Tag teal dot',
      selector: '.os-tag[data-hue="teal"] .os-tag-dot',
      background: 'teal',
    },
  ],
  states: ['hover', 'pressed', 'focus'],
  parityCells: '.specimen-cell',
} satisfies ComponentGates;

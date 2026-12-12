import type { ComponentGates } from '../../../gates/density.ts';
import type { ByRole } from '../../../gates/overlay.ts';

const row = (name: string): ByRole => ({ role: 'link', name });

export default {
  density: [
    { name: 'List sheet', selector: '.os-list', border: 0, radius: 'flat' },
    {
      name: 'List row',
      selector: '.os-list-row[data-layout="row"]',
      height: 36,
      border: 0,
      padding: { top: 0, right: 8, bottom: 0, left: 8 },
      coarse: { height: 44 },
    },
    { name: 'List hairline', selector: '.os-list-item + .os-list-item', border: { top: 0 } },
    {
      name: 'List title',
      selector: '.os-list-title',
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 480,
      coarse: { fontSize: 15, lineHeight: 20 },
    },
    {
      name: 'List summary',
      selector: '[data-layout="row"] .os-list-summary',
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 400,
      coarse: { fontSize: 15, lineHeight: 20 },
    },
    {
      name: 'List meta',
      selector: '[data-layout="row"] .os-list-meta',
      fontSize: 12,
      lineHeight: 16,
      coarse: { fontSize: 13, lineHeight: 18 },
    },
    {
      name: 'List stacked summary',
      selector: '[data-layout="stacked"] .os-list-summary',
      fontSize: 12,
      lineHeight: 16,
      fontWeight: 400,
      coarse: { fontSize: 13, lineHeight: 18 },
    },
    {
      name: 'List stacked meta',
      selector: '[data-layout="stacked"] .os-list-meta',
      fontSize: 12,
      lineHeight: 18,
      coarse: { fontSize: 13, lineHeight: 20 },
    },
    {
      name: 'List stacked row',
      selector: '.os-list-row[data-layout="stacked"]',
      padding: { top: 5, right: 8, bottom: 5, left: 8 },
    },
  ],
  keyboard: [
    {
      name: 'Tab reaches the first interactive row',
      do: [{ press: 'Tab' }],
      expect: { focused: row('Rest A link row at rest. 09:12') },
    },
    {
      name: 'Tab moves to the next interactive row',
      do: [{ press: 'Tab' }],
      expect: { focused: row('Hover A link row with the pointer on it. 09:06') },
    },
    {
      name: 'Enter activates the focused row',
      do: [{ press: 'Enter' }],
      expect: { hash: '#hover' },
    },
  ],
  states: ['hover', 'pressed', 'focus'],
  slots: ['.os-list-leading', '.os-list-title', '.os-list-summary', '.os-list-meta'],
} satisfies ComponentGates;

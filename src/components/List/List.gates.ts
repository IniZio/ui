import type { ComponentGates } from '../../../gates/density.ts';
import type { ByRole } from '../../../gates/overlay.ts';

const row = (name: string): ByRole => ({ role: 'link', name });

export default {
  density: [
    { name: 'List sheet', selector: '.os-list', border: 1, radius: 'sheet' },
    {
      name: 'List row',
      selector: '.os-list-row[data-layout="row"]',
      height: 40,
      border: 0,
      padding: { top: 0, right: 12, bottom: 0, left: 12 },
    },
    { name: 'List hairline', selector: '.os-list-item + .os-list-item', border: { top: 1 } },
    {
      name: 'List title',
      selector: '.os-list-title',
      fontSize: 14,
      lineHeight: 20,
      fontWeight: 550,
    },
    {
      name: 'List summary',
      selector: '.os-list-summary',
      fontSize: 14,
      lineHeight: 20,
      fontWeight: 400,
    },
    {
      name: 'List meta',
      selector: '.os-list-meta',
      fontSize: 12,
      lineHeight: 16,
    },
    {
      name: 'List stacked row',
      selector: '.os-list-row[data-layout="stacked"]',
      padding: 12,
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

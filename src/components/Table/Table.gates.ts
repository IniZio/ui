import type { ComponentGates } from '../../../gates/density.ts';

const CELL_PADDING = { top: 0, right: 12, bottom: 0, left: 12 } as const;

export default {
  density: [
    {
      name: 'Table head cell',
      selector: '.os-table th',
      height: 32,
      fontSize: 12,
      lineHeight: 16,
      fontWeight: 600,
      padding: CELL_PADDING,
    },
    { name: 'Table head rule', selector: '.os-table th', border: { bottom: 2 } },
    {
      name: 'Table cell',
      selector: '.os-table tbody tr:nth-child(2) td:nth-child(3)',
      height: 32,
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 400,
      border: { top: 1, right: 0, bottom: 0, left: 0 },
      padding: CELL_PADDING,
    },
    {
      name: 'Table id cell',
      selector: '.os-table tbody td[data-kind="id"]',
      height: 32,
      fontSize: 12,
      lineHeight: 16,
      padding: CELL_PADDING,
    },
  ],
  states: ['hover', 'pressed', 'focus'],
  slots: ['.os-table th', '.os-table td'],
} satisfies ComponentGates;

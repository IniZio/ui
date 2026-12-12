import type { ComponentGates } from '../../../gates/density.ts';

const CELL_PADDING = { top: 0, right: 12, bottom: 0, left: 12 } as const;

export default {
  density: [
    { name: 'Table sheet', selector: '.os-table', border: 0, radius: 'flat' },
    {
      name: 'Table head cell',
      selector: '.os-table th',
      height: 28,
      fontSize: 12,
      lineHeight: 16,
      fontWeight: 480,
      padding: CELL_PADDING,
      coarse: { height: 44, fontSize: 13, lineHeight: 18 },
    },
    { name: 'Table head rule', selector: '.os-table th', border: { bottom: 0 } },
    {
      name: 'Table cell',
      selector: '.os-table tbody tr:nth-child(2) td:nth-child(3)',
      height: 36,
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 400,
      border: 0,
      padding: CELL_PADDING,
      coarse: { height: 44, fontSize: 15, lineHeight: 20 },
    },
    { name: 'Table xs column', selector: '.os-table th[data-width="xs"]', width: 64 },
    { name: 'Table sm column', selector: '.os-table th[data-width="sm"]', width: 96 },
    { name: 'Table md column', selector: '.os-table th[data-width="md"]', width: 144 },
    { name: 'Table lg column', selector: '.os-table th[data-width="lg"]', width: 224 },
    {
      name: 'Table first row is a 36px row',
      selector: '.os-table tbody tr:first-child td',
      height: 36,
      coarse: { height: 44 },
    },
    {
      name: 'Table truncated cell stays one row, the first row of its table',
      selector: '.os-table tbody tr:first-child td[data-truncate]',
      height: 36,
      coarse: { height: 44 },
    },
    {
      name: 'Table id cell',
      selector: '.os-table tbody tr:not(:first-child) td[data-kind="id"]',
      height: 36,
      fontSize: 13,
      lineHeight: 18,
      padding: CELL_PADDING,
      coarse: { height: 44, fontSize: 15, lineHeight: 20 },
    },
    {
      name: 'Table selected row text stays ink',
      selector: '.os-table tbody tr[data-selected] td:nth-child(3)',
      color: 'text',
    },
    {
      name: 'Table selected row id stays muted',
      selector: '.os-table tbody tr[data-selected] td[data-kind="id"]',
      color: 'muted',
    },
  ],
  states: ['hover', 'pressed', 'focus'],
  slots: ['.os-table th', '.os-table td'],
} satisfies ComponentGates;

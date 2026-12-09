import type { ComponentGates } from '../../../gates/density.ts';

const CELL_PADDING = { top: 0, right: 12, bottom: 0, left: 12 } as const;

export default {
  density: [
    { name: 'Table sheet', selector: '.os-table', border: 1, radius: 'sheet' },
    {
      name: 'Table head cell',
      selector: '.os-table th',
      height: 36,
      fontSize: 12,
      lineHeight: 16,
      fontWeight: 500,
      padding: CELL_PADDING,
    },
    { name: 'Table head rule', selector: '.os-table th', border: { bottom: 1 } },
    {
      name: 'Table cell',
      selector: '.os-table tbody tr:nth-child(2) td:nth-child(3)',
      height: 40,
      fontSize: 14,
      lineHeight: 20,
      fontWeight: 400,
      border: { top: 1, right: 0, bottom: 0, left: 0 },
      padding: CELL_PADDING,
    },
    { name: 'Table xs column', selector: '.os-table th[data-width="xs"]', width: 64 },
    { name: 'Table sm column', selector: '.os-table th[data-width="sm"]', width: 96 },
    { name: 'Table md column', selector: '.os-table th[data-width="md"]', width: 144 },
    { name: 'Table lg column', selector: '.os-table th[data-width="lg"]', width: 224 },
    {
      name: 'Table truncated cell stays one row',
      selector: '.os-table td[data-truncate]',
      height: 40,
    },
    {
      name: 'Table id cell',
      selector: '.os-table tbody td[data-kind="id"]',
      height: 40,
      fontSize: 12,
      lineHeight: 16,
      padding: CELL_PADDING,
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

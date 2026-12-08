import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Table head cell',
      selector: '.os-table th',
      height: 32,
      fontSize: 12,
      lineHeight: 16,
      fontWeight: 600,
      padding: 0,
    },
    {
      name: 'Table cell',
      selector: '.os-table tbody tr:nth-child(2) td:nth-child(3)',
      height: 32,
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 400,
      border: 1,
      padding: 0,
    },
    {
      name: 'Table id cell',
      selector: '.os-table tbody td[data-kind="id"]',
      height: 32,
      fontSize: 12,
      lineHeight: 16,
      padding: 0,
    },
  ],
} satisfies ComponentGates;

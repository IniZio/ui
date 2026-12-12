import type { ComponentGates } from '../../../gates/density.ts';
import type { ByRole } from '../../../gates/overlay.ts';

const box = (name: string): ByRole => ({ role: 'checkbox', name });
const selection: ByRole = { role: 'region', name: 'Selection' };

const CELL_PADDING = { top: 0, right: 12, bottom: 0, left: 12 } as const;

export default {
  density: [
    { name: 'Table sheet', selector: '.os-table', border: 0, radius: 'flat' },
    {
      name: 'Table head cell',
      selector: '.os-table th:not([data-kind="select"], [data-kind="mark"], [data-kind="actions"])',
      height: 28,
      fontSize: 12,
      lineHeight: 16,
      fontWeight: 480,
      padding: CELL_PADDING,
    },
    { name: 'Table head rule', selector: '.os-table th', border: { bottom: 0 } },
    {
      name: 'Table cell',
      selector: '.os-table tbody tr:nth-child(2) td:nth-child(3):not([data-kind])',
      height: 36,
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 400,
      border: 0,
      padding: CELL_PADDING,
    },
    { name: 'Table xs column', selector: '.os-table th[data-width="xs"]', width: 64 },
    { name: 'Table sm column', selector: '.os-table th[data-width="sm"]', width: 96 },
    { name: 'Table md column', selector: '.os-table th[data-width="md"]', width: 144 },
    { name: 'Table lg column', selector: '.os-table th[data-width="lg"]', width: 224 },
    {
      name: 'Table first row is a 36px row',
      selector: '.os-table tbody tr:first-child td',
      height: 36,
    },
    {
      name: 'Table truncated cell stays one row, the first row of its table',
      selector: '.os-table tbody tr:first-child td[data-truncate]',
      height: 36,
    },
    {
      name: 'Table id cell',
      selector: '.os-table tbody tr:not(:first-child) td[data-kind="id"]',
      height: 36,
      fontSize: 13,
      lineHeight: 18,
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
    {
      name: 'Table select column',
      selector: '.os-table th[data-kind="select"]',
      width: 44,
      padding: { top: 0, right: 0, bottom: 0, left: 16 },
    },
    { name: 'Table mark column', selector: '.os-table th[data-kind="mark"]', width: 28 },
    { name: 'Table actions column', selector: '.os-table th[data-kind="actions"]', width: 48 },
    {
      name: 'Table selectable row is a 36px row',
      selector: '.os-table[data-selectable] tbody tr td',
      height: 36,
    },
  ],
  keyboard: [
    {
      name: 'Space on the checkbox of the selected run clears it and the selection bar goes',
      do: [{ focus: box('Select run 1505') }, { press: 'Space' }],
      expect: { hidden: selection },
    },
    {
      name: 'Space on it again selects the run and the selection bar shows',
      do: [{ press: 'Space' }],
      expect: { shown: selection },
    },
    {
      name: 'Space on select all selects every run, and Space again clears them',
      do: [{ focus: box('Select all runs') }, { press: 'Space' }, { press: 'Space' }],
      expect: { hidden: selection },
    },
    {
      name: 'Space on select all selects every run again',
      do: [{ press: 'Space' }],
      expect: { shown: selection },
    },
    {
      name: 'Space on a run checkbox while every run is selected keeps the bar',
      do: [{ focus: box('Select run 1504') }, { press: 'Space' }],
      expect: { shown: selection },
    },
  ],
  states: ['hover', 'pressed', 'focus'],
  slots: ['.os-table th', '.os-table td'],
} satisfies ComponentGates;

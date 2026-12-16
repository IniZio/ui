import type { ComponentGates } from '../../../gates/density.ts';
import type { ByRole } from '../../../gates/overlay.ts';

const box = (name: string): ByRole => ({ role: 'checkbox', name });
const selection: ByRole = { role: 'region', name: 'Selection' };

const CELL_PADDING = { top: 0, right: 12, bottom: 0, left: 12 } as const;
const COMPACT_PADDING = { top: 0, right: 4, bottom: 0, left: 4 } as const;

export default {
  density: [
    { name: 'Table sheet', selector: '.os-table', border: 0, radius: 'flat' },
    {
      name: 'Table head cell',
      selector:
        '.os-table:not([data-density]) th:not([data-kind="select"], [data-kind="mark"], [data-kind="thumb"], [data-kind="actions"])',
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
      selector:
        '.os-table:not([data-density]) tbody tr:nth-child(2) td:nth-child(3):not([data-kind])',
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
    { name: 'Table xl column', selector: '.os-table th[data-width="xl"]', width: 288 },
    {
      name: 'Table first row is a 36px row',
      selector: '.os-table:not([data-phone]) tbody tr:first-child td',
      height: 36,
      coarse: { height: 44 },
    },
    {
      name: 'Table truncated cell stays one row, the first row of its table',
      selector: '.os-table:not([data-phone]) tbody tr:first-child td[data-truncate]',
      height: 36,
      coarse: { height: 44 },
    },
    {
      name: 'Table id cell',
      selector: '.os-table:not([data-density]) tbody tr:not(:first-child) td[data-kind="id"]',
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
    {
      name: 'Table select column',
      selector: '.os-table:not([data-phone]) th[data-kind="select"]',
      width: 42,
      padding: { top: 0, right: 4, bottom: 0, left: 16 },
    },
    {
      name: 'Table compact cell has 4px sides',
      selector:
        '.os-table[data-density="compact"]:not([data-phone]) tbody td:is([data-kind="id"], :not([data-kind]):not([data-align="end"]))',
      height: 36,
      fontSize: 13,
      lineHeight: 18,
      padding: COMPACT_PADDING,
      coarse: { height: 44, fontSize: 15, lineHeight: 20 },
    },
    {
      name: 'Table compact head has 4px sides',
      selector:
        '.os-table[data-density="compact"]:not([data-phone]) th:not([data-kind="select"], [data-kind="actions"], [data-align="end"])',
      height: 28,
      padding: COMPACT_PADDING,
      coarse: { height: 44 },
    },
    {
      name: 'Table compact figure at the end keeps 12px after it',
      selector: '.os-table[data-density="compact"]:not([data-phone]) :is(th, td)[data-align="end"]',
      padding: { top: 0, right: 12, bottom: 0, left: 4 },
    },
    {
      name: 'Table mark column',
      selector: '.os-table:not([data-phone]) th[data-kind="mark"]',
      width: 28,
      coarse: { width: 32 },
    },
    {
      name: 'Table thumb column, a micro Thumb with 12px before it and 4px after',
      selector: '.os-table:not([data-phone]) th[data-kind="thumb"]',
      width: 40,
      padding: { top: 0, right: 4, bottom: 0, left: 12 },
      coarse: { width: 43 },
    },
    {
      name: 'Table actions column',
      selector: '.os-table:not([data-phone]) th[data-kind="actions"]',
      width: 28,
      coarse: { width: 40 },
    },
    {
      name: 'Table selectable row is a 36px row',
      selector: '.os-table[data-selectable] tbody tr td',
      height: 36,
      coarse: { height: 44 },
    },
    {
      name: 'Table list table keeps its columns and 36px rows on a desktop',
      selector: ".os-table[data-phone='list'] tbody tr td:not([data-part='title'])",
      height: 36,
      coarse: { height: 44 },
      at: ['desktop', 'tablet'],
    },
    {
      name: 'Table column that gives way keeps its padding on a desktop',
      selector: ".os-table[data-phone='list'] tr > :nth-child(3)",
      padding: { top: 0, right: 4, bottom: 0, left: 4 },
      at: ['desktop'],
    },
    {
      name: 'Table columns that give way take no width from 640 to 1023px wide, head and cells',
      selector:
        ".os-table[data-phone='list'] tr > :is(:nth-child(3), :nth-child(7), :nth-child(8))",
      width: 0,
      padding: 0,
      at: ['tablet'],
    },
    {
      name: 'Table list row on a phone: 10px over and under, 16 before, 8 after',
      selector: ".os-table[data-phone='list'] tbody tr:has(> td)",
      padding: { top: 10, right: 8, bottom: 10, left: 16 },
      at: ['phone'],
    },
    {
      name: 'Table column heads: a 28px row, gone on a phone',
      selector: ".os-table[data-phone='list'] thead tr",
      height: 28,
      coarse: { height: 44 },
      phone: { height: 0 },
    },
    {
      name: 'Table list title: one line in a table, two at most in a list row',
      selector: ".os-table[data-phone='list'] tbody tr:first-child .os-table-title-text",
      height: 18,
      fontSize: 13,
      lineHeight: 18,
      coarse: { height: 20, fontSize: 15, lineHeight: 20 },
      phone: { height: 40 },
    },
    {
      name: 'Table list meta: small muted text on the second line of a list row',
      selector: ".os-table[data-phone='list'] tbody td[data-part='meta']",
      fontSize: 13,
      lineHeight: 18,
      color: 'muted',
      at: ['phone'],
    },
    {
      name: 'Table list meta: the first starts at the title edge, in a compact table too',
      selector: ".os-table[data-phone='list'] tbody td:nth-child(1 of [data-part='meta'])",
      padding: { left: 0, right: 0 },
      at: ['phone'],
    },
    {
      name: 'Table list meta: 8px before each later one and none after, in a compact table too',
      selector: ".os-table[data-phone='list'] tbody td[data-part='meta'] ~ td[data-part='meta']",
      padding: { left: 8, right: 0 },
      at: ['phone'],
    },
    {
      name: 'Table list labels: one badge line on the third line of a list row',
      selector: ".os-table[data-phone='list'] .os-table-labels",
      height: 22,
      at: ['phone'],
    },
    {
      name: 'Table list title with inline labels: one text line, the labels beside it',
      selector:
        ".os-table[data-phone='list'] .os-table-title[data-labels='inline'] .os-table-title-text",
      height: 18,
      coarse: { height: 20 },
    },
    {
      name: 'Table list lead: the checkbox stands in for the glyph once a row is selected',
      selector:
        ".os-table[data-phone='list']:has(tbody tr[aria-selected='true']) tbody td[data-part='lead']",
      width: 0,
      height: 0,
      at: ['phone'],
    },
    {
      name: 'Table list select cell: the lead column, 20px wide',
      selector:
        ".os-table[data-phone='list']:has(tbody tr[aria-selected='true']) tbody td[data-kind='select']",
      width: 20,
      height: 20,
      at: ['phone'],
    },
    {
      name: 'Table title link keeps the title text: 18px line, text colour; a 44px tap under a finger',
      selector: '.os-table a.os-table-title-text',
      height: 18,
      fontSize: 13,
      lineHeight: 18,
      color: 'text',
      coarse: { height: 44, fontSize: 15, lineHeight: 20 },
    },
  ],
  align: [
    {
      name: 'Table head and body share column edges',
      check: 'column',
      table: '.os-table',
      head: 'thead th',
      body: 'tbody tr:not(.os-group-header-row) > td',
      at: ['desktop', 'tablet'],
    },
    {
      name: 'Table selection column aligns head and rows',
      check: 'column',
      table: '.os-table',
      head: "thead th[data-kind='select']",
      body: "tbody td[data-kind='select']",
      content: '.os-checkbox-box',
      at: ['desktop', 'tablet'],
    },
    {
      name: 'Table checkbox on the title',
      check: 'on-text',
      row: '.os-table tbody tr:has(.os-table-title-text):has(.os-checkbox)',
      mark: '.os-checkbox-box',
      label: '.os-table-title-text',
      at: ['desktop', 'tablet'],
    },
    {
      name: 'Table status on the title',
      check: 'on-text',
      row: '.os-table tbody tr:has(.os-table-title-text):has(.os-status)',
      mark: '.os-status',
      label: '.os-table-title-text',
      at: ['desktop', 'tablet'],
    },
    {
      name: 'Table status on the title, phone list',
      check: 'on-text',
      row: ".os-table:not([data-phone='list']:is([data-selecting], :has(> tbody > tr[aria-selected='true']))) tbody tr:has(.os-table-title-text):has(.os-status)",
      mark: '.os-status',
      label: '.os-table-title-text',
      at: ['phone'],
    },
    {
      name: 'Table checkbox on the title, phone list while selecting',
      check: 'on-text',
      row: ".os-table[data-phone='list']:is([data-selecting], :has(> tbody > tr[aria-selected='true'])) tbody tr:has(.os-table-title-text):has(.os-checkbox)",
      mark: '.os-checkbox-box',
      label: '.os-table-title-text',
      at: ['phone'],
    },
    {
      name: 'Table priority on the title',
      check: 'on-text',
      row: '.os-table tbody tr:has(.os-table-title-text):has(.os-priority)',
      mark: '.os-priority',
      label: '.os-table-title-text',
      at: ['desktop'],
    },
    {
      name: 'Table avatar on the title',
      check: 'on-text',
      row: '.os-table tbody tr:has(.os-table-title-text):has(.os-avatar)',
      mark: '.os-avatar',
      label: '.os-table-title-text',
    },
    {
      name: 'Table linked title starts on its column head',
      check: 'column',
      table: '.os-table:has(a.os-table-title-text)',
      head: 'thead th',
      body: 'tbody tr > td',
    },
    {
      name: 'Table group glyph on its name',
      check: 'on-text',
      row: '.os-table .os-group-header-label',
      mark: ':scope > svg.os-icon',
      label: '.os-group-header-name',
    },
    {
      name: 'Table icon button glyph centred',
      check: 'centred',
      control: '.os-table .os-icon-button',
    },
    {
      name: 'Table group toggle glyph centred',
      check: 'centred',
      control: '.os-table .os-group-header-toggle',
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
  phoneKeyboard: [
    {
      name: 'a group header sticks under the 48px title bar while its group scrolls',
      do: [{ scrollTo: { role: 'button', name: 'More actions for run 1487' } }],
      expect: { top: { of: { role: 'button', name: 'Collapse Canceled' }, min: 48, max: 60 } },
    },
    {
      name: 'the header of the group above has gone with its rows',
      expect: { top: { of: { role: 'button', name: 'Collapse Failed' }, max: 0 } },
    },
  ],
  states: ['hover', 'pressed', 'focus'],
  slots: ['.os-table th', '.os-table td', '.os-table-title-text', '.os-table-labels'],
} satisfies ComponentGates;

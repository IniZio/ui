import type { ComponentGates } from '../../../gates/density.ts';

const TABLE = '.os-data-table-scroller:not([data-list]) .os-data-table-table';
const LIST = '.os-data-table-scroller[data-list] .os-data-table-table';
const DESKTOP = ['desktop', 'tablet'] as const;

export default {
  reactOnly: 'Script decides which rows and columns are drawn and how wide they are.',
  density: [
    {
      name: 'DataTable head',
      selector: `${TABLE} thead th[data-head]:not([aria-sort], [rowspan])`,
      at: DESKTOP,
      height: 28,
      fontSize: 12,
      lineHeight: 16,
      fontWeight: 480,
      border: 0,
      color: 'muted',
      background: 'raised',
      coarse: { height: 44, fontSize: 13, lineHeight: 18 },
    },
    {
      name: 'DataTable band head',
      selector: `${TABLE} thead th[data-band]`,
      at: DESKTOP,
      height: 28,
      fontSize: 12,
      lineHeight: 16,
      fontWeight: 480,
      color: 'muted',
      background: 'raised',
      coarse: { height: 28, fontSize: 13, lineHeight: 18 },
    },
    {
      name: 'DataTable sorted head is ink',
      selector: `${TABLE} thead th[aria-sort]`,
      at: DESKTOP,
      color: 'text',
    },
    {
      name: 'DataTable row',
      selector: `${TABLE} tbody tr[data-kind="row"] td:not([data-tone])`,
      at: DESKTOP,
      height: 36,
      fontSize: 13,
      lineHeight: 18,
      border: 0,
      color: 'text',
      coarse: { height: 44, fontSize: 15, lineHeight: 20 },
    },
    {
      name: 'DataTable muted cell',
      selector: `${TABLE} tbody td[data-tone="muted"]`,
      at: DESKTOP,
      color: 'muted',
    },
    {
      name: 'DataTable cell padding is a Table cell padding',
      selector: `${TABLE} tbody tr[data-kind="row"] td:not([data-level]) > .os-data-table-cell`,
      at: DESKTOP,
      padding: { top: 0, right: 12, bottom: 0, left: 12 },
    },
    {
      name: 'DataTable head padding is its cell padding',
      selector: `${TABLE} thead th[data-head] > .os-data-table-head`,
      at: DESKTOP,
      padding: { top: 0, right: 12, bottom: 0, left: 12 },
    },
    {
      name: 'DataTable group row is as high as a row',
      selector: '.os-data-table-table tbody tr[data-kind="group"] td',
      height: 36,
      coarse: { height: 44 },
    },
    {
      name: 'DataTable totals row',
      selector: '.os-data-table-table tfoot td',
      height: 36,
      fontWeight: 480,
      coarse: { height: 44 },
    },
    {
      name: 'DataTable level 2 steps in 20px',
      selector: '.os-data-table-table td[data-level="2"] > .os-data-table-cell',
      padding: { left: 32 },
    },
    {
      name: 'DataTable checkbox column',
      selector: '.os-data-table-table thead th[data-part="select"]',
      width: 42,
      coarse: { width: 48 },
    },
    {
      name: 'DataTable list row below 640px',
      selector: `${LIST} tbody tr[data-kind="row"] td`,
      at: ['phone'],
      height: 52,
    },
  ],
  align: [
    {
      name: 'DataTable heads line up with their cells',
      check: 'column',
      at: DESKTOP,
      table: `${TABLE}:not(:has([data-band]))`,
      head: 'th[data-head]',
      body: 'tbody tr[data-kind="row"] > td:not([data-part])',
      content: ':scope > :is(.os-data-table-head, .os-data-table-cell)',
    },
  ],
  states: ['hover', 'focus'],
  hitAreaExceptions: [
    {
      selector:
        '.os-data-table-table > tbody > tr > td[tabindex="0"], .os-data-table-table > tbody > tr:first-child :is(button, input)',
      reason:
        'The row is 44px high, which the density rows measure. The browser gives the pixel it shares with the sticky head above it to the head, so the probe counts 43.',
    },
    {
      selector: '.os-data-table-table th[data-head] .os-button',
      reason:
        'The menu button of a head is 36 by 44px beside the 16px resize handle. A long press on the head opens the same menu.',
    },
  ],
  slots: ['.os-data-table-cell', '.os-data-table-detail'],
} satisfies ComponentGates;

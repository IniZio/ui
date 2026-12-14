import type { ComponentGates } from '../../../gates/density.ts';
import type { ByRole } from '../../../gates/overlay.ts';

const row = (name: string): ByRole => ({ role: 'link', name });
const button = (name: string): ByRole => ({ role: 'button', name });
const FIRST =
  'Ines Varga, mentioned you Review the ledger migration plan Ines Varga mentioned you: can you confirm the rollback step? Waiting 4m ago';
const SECOND =
  'Review agent, failed Refund webhooks failed on retry 2 of 38 tests fail after the timeout change; reverting one line is proposed Failed 12m ago';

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
    {
      name: 'List current row',
      selector: '.os-list-row[aria-current="page"]',
      height: 36,
      radius: 'sheet',
      background: 'selected',
      color: 'on-selected',
      coarse: { height: 44 },
    },
    { name: 'List hairline', selector: '.os-list-item + .os-list-item', border: { top: 0 } },
    {
      name: 'List title',
      selector: '.os-list-item:not([data-layout="inbox"], [data-layout="step"]) .os-list-title',
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 480,
      coarse: { fontSize: 15, lineHeight: 20 },
    },
    {
      name: 'List title holding a Skeleton takes the free width, not its empty content',
      selector:
        '.os-list-row[data-layout="row"]:not(:has(> .os-list-summary)) > .os-list-title:has(> .os-skeleton)',
      width: 624,
    },
    {
      name: 'List title Skeleton beside a summary shares the free width with it',
      selector:
        '.os-list-row[data-layout="row"]:has(> .os-list-summary) > .os-list-title:has(> .os-skeleton)',
      width: 306,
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
    {
      name: 'List inbox row',
      selector: '.os-list-row[data-layout="inbox"]',
      height: 44,
      border: 0,
      padding: { top: 0, right: 16, bottom: 0, left: 16 },
      coarse: { height: 60, padding: { right: 96 } },
      phone: { height: 76, padding: { top: 12, right: 16, bottom: 12, left: 16 } },
    },
    {
      name: 'List inbox read title',
      selector: '.os-list-item[data-layout="inbox"]:not([data-unread]) .os-list-title',
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 400,
      coarse: { fontSize: 15, lineHeight: 20 },
    },
    {
      name: 'List inbox unread title',
      selector: '.os-list-item[data-layout="inbox"][data-unread] .os-list-title',
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 480,
      coarse: { fontSize: 15, lineHeight: 20 },
    },
    {
      name: 'List inbox preview',
      selector: '[data-layout="inbox"] .os-list-summary',
      fontSize: 12,
      lineHeight: 16,
      fontWeight: 400,
      coarse: { fontSize: 13, lineHeight: 18 },
    },
    {
      name: 'List step row',
      selector: '.os-list-row[data-layout="step"]',
      height: 36,
      border: 0,
      padding: { top: 0, right: 12, bottom: 0, left: 12 },
      coarse: { height: 48 },
      phone: { height: 70, padding: { top: 10, right: 12, bottom: 10, left: 12 } },
    },
    {
      name: 'List step title',
      selector: '[data-layout="step"] .os-list-title',
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 400,
      coarse: { fontSize: 15, lineHeight: 20 },
    },
    {
      name: 'List step code column',
      selector: '.os-list-code',
      width: 68,
      at: ['desktop', 'tablet'],
    },
    { name: 'List step hairline', selector: '.os-list-item + .os-list-item', border: { top: 0 } },
  ],
  align: [
    {
      name: 'List leading mark on the title',
      check: 'on-text',
      row: '.os-list-row:has(.os-list-leading)',
      mark: '.os-list-leading > *',
      label: '.os-list-title',
    },
    {
      name: 'List unread dot on the title',
      check: 'on-text',
      row: '.os-list-item:has(.os-list-unread)',
      mark: '.os-list-unread',
      label: '.os-list-title',
    },
    {
      name: 'List icon button glyph centred',
      check: 'centred',
      control: '.os-list .os-icon-button',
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
    {
      name: 'Tab from an inbox row reaches its Archive action, which shows on focus',
      do: [{ focus: row(FIRST) }, { press: 'Tab' }],
      expect: { focused: button('Archive: Review the ledger migration plan') },
    },
    {
      name: 'Tab moves on to the Snooze action',
      do: [{ press: 'Tab' }],
      expect: { focused: button('Snooze: Review the ledger migration plan') },
    },
    {
      name: 'Tab leaves the row actions for the next inbox row',
      do: [{ press: 'Tab' }],
      expect: { focused: row(SECOND) },
    },
    {
      name: 'Shift+Tab from the next inbox row returns to the Snooze action',
      do: [{ press: 'Shift+Tab' }],
      expect: { focused: button('Snooze: Review the ledger migration plan') },
    },
  ],
  states: ['hover', 'pressed', 'focus'],
  slots: [
    '.os-list-leading',
    '.os-list-code',
    '.os-list-title',
    '.os-list-summary',
    '.os-list-meta',
    '.os-list-trailing',
  ],
} satisfies ComponentGates;

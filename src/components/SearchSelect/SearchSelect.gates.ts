import type { ComponentGates } from '../../../gates/density.ts';
import type { ByRole, KeyStep } from '../../../gates/overlay.ts';

const trigger: ByRole = { role: 'combobox', name: 'Repository' };
const popup: ByRole = { role: 'dialog', name: 'Repository' };
const search: ByRole = { role: 'combobox', name: 'Find a repository' };
const OPEN = '.os-search-select-popup:is(:popover-open, [data-open])';
const REST_HEIGHT = 524;
const GAP = 48;

const desktopKeyboard: readonly KeyStep[] = [
  {
    name: 'opens on Enter',
    do: [{ focus: trigger }, { press: 'Enter' }],
    expect: { shown: popup },
  },
  { name: 'focus moves into the search field', expect: { focused: search } },
  {
    name: 'ArrowDown twice and Enter pick a row and close the list',
    do: [{ press: 'ArrowDown' }, { press: 'ArrowDown' }, { press: 'Enter' }],
    expect: { hidden: popup },
  },
  { name: 'focus returns to the trigger after a pick', expect: { focused: trigger } },
  {
    name: 'ArrowDown on the trigger opens the list in the search field',
    do: [{ press: 'ArrowDown' }],
    expect: { focused: search },
  },
  { name: 'Escape closes', do: [{ press: 'Escape' }], expect: { hidden: popup } },
  { name: 'focus returns to the trigger after Escape', expect: { focused: trigger } },
  {
    name: 'ArrowUp on the trigger opens the list again',
    do: [{ press: 'ArrowUp' }],
    expect: { focused: search },
  },
  {
    name: 'Enter on a disabled row keeps the list open',
    do: [{ press: 'Home' }, ...Array(6).fill({ press: 'ArrowDown' }), { press: 'Enter' }],
    expect: { shown: popup },
  },
  { name: 'Escape closes once more', do: [{ press: 'Escape' }], expect: { hidden: popup } },
  { name: 'opens before an outside click', do: [{ press: 'Enter' }], expect: { focused: search } },
  { name: 'an outside click closes', do: [{ click: 'outside' }], expect: { hidden: popup } },
];

/** At phone width the list is a bottom sheet and nothing takes focus on open, so the keyboard does not rise. */
const phoneKeyboard: readonly KeyStep[] = [
  {
    name: 'opens on Enter',
    do: [{ focus: trigger }, { press: 'Enter' }],
    expect: { shown: popup },
  },
  { name: 'focus stays on the trigger', expect: { focused: trigger } },
  {
    name: 'at rest the sheet is at most 62dvh high',
    expect: { height: { of: popup, max: REST_HEIGHT } },
  },
  {
    name: 'ArrowDown on the trigger moves focus into the search field',
    do: [{ press: 'ArrowDown' }],
    expect: { focused: search },
  },
  {
    name: 'with the search field focused the sheet rises to var(--os-sheet-gap) from the top',
    expect: { top: { of: popup, min: GAP - 1, max: GAP + 1 } },
  },
  { name: 'Escape closes the sheet', do: [{ press: 'Escape' }], expect: { hidden: popup } },
  { name: 'focus returns to the trigger', expect: { focused: trigger } },
  { name: 'opens before a scrim tap', do: [{ press: 'Enter' }], expect: { shown: popup } },
  { name: 'a scrim tap closes the sheet', do: [{ tap: 'scrim' }], expect: { hidden: popup } },
  { name: 'focus returns after the scrim tap', expect: { focused: trigger } },
];

export default {
  density: [
    {
      name: 'SearchSelect trigger md',
      selector: '.os-search-select-trigger[data-size="md"]',
      height: 28,
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 400,
      border: 0,
      radius: 'control',
      padding: { left: 10, right: 10 },
      coarse: { height: 36, fontSize: 15, lineHeight: 20, padding: { left: 12, right: 12 } },
    },
    {
      name: 'SearchSelect trigger sm',
      selector: '.os-search-select-trigger[data-size="sm"]',
      height: 24,
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 400,
      border: 0,
      radius: 'control',
      padding: { left: 8, right: 8 },
      coarse: { height: 36, fontSize: 15, lineHeight: 20 },
    },
    {
      name: 'SearchSelect trigger chevron',
      selector: '.os-search-select-chevron',
      width: 14,
      height: 14,
      coarse: { width: 16, height: 16 },
    },
    {
      name: 'SearchSelect popup',
      selector: OPEN,
      padding: 4,
      border: 0,
      radius: 'sheet',
      phone: { padding: { top: 24, right: 8, bottom: 8, left: 8 }, radius: 'modal' },
    },
    {
      name: 'SearchSelect popup width',
      selector: OPEN,
      width: 280,
      phone: { width: 390 },
    },
    {
      name: 'SearchSelect sheet sits on the bottom edge',
      selector: OPEN,
      at: ['phone'],
      width: 390,
      bottom: 0,
    },
    {
      name: 'SearchSelect sheet grabber',
      selector: OPEN,
      at: ['phone'],
      pseudo: '::after',
      width: 36,
      height: 4,
    },
    {
      name: 'SearchSelect search field',
      selector: `${OPEN} .os-search-select-search .os-input`,
      height: 28,
      fontSize: 13,
      lineHeight: 18,
      radius: 'control',
      coarse: { height: 44, fontSize: 16, lineHeight: 20 },
    },
    {
      name: 'SearchSelect row',
      selector: `${OPEN} .os-search-select-item`,
      height: 28,
      fontSize: 13,
      lineHeight: 18,
      padding: { left: 8, right: 8 },
      border: 0,
      radius: 'mark',
      coarse: { height: 44, fontSize: 15, lineHeight: 20 },
    },
    {
      name: 'SearchSelect row text',
      selector: `${OPEN} .os-search-select-item:not([aria-disabled="true"], [data-disabled])`,
      color: 'text',
    },
    {
      name: 'SearchSelect disabled row text',
      selector: `${OPEN} .os-search-select-item:is([aria-disabled="true"], [data-disabled])`,
      color: 'disabled',
    },
    {
      name: 'SearchSelect highlighted row',
      selector: `${OPEN} .os-search-select-item[data-highlighted]`,
      at: ['desktop', 'tablet'],
      background: 'hover',
    },
    {
      name: 'SearchSelect tick column',
      selector: `${OPEN} .os-search-select-tick`,
      width: 14,
      height: 14,
      coarse: { width: 16, height: 16 },
    },
    {
      name: 'SearchSelect note',
      selector: `${OPEN} .os-search-select-note`,
      fontSize: 12,
      lineHeight: 16,
      color: 'muted',
      coarse: { fontSize: 13, lineHeight: 18 },
    },
    {
      name: 'SearchSelect status line',
      selector: `${OPEN} .os-search-select-status`,
      padding: 8,
      fontSize: 12,
      lineHeight: 16,
      color: 'muted',
      coarse: { fontSize: 13, lineHeight: 18 },
    },
    {
      name: 'SearchSelect footer sits under a hairline',
      selector: `${OPEN} .os-search-select-foot`,
      padding: { top: 8, right: 12, bottom: 8, left: 12 },
      border: { top: 1 },
      phone: { padding: { top: 8, right: 16, bottom: 8, left: 16 }, border: { top: 1 } },
    },
  ],
  align: [
    {
      name: 'SearchSelect tick on its label',
      check: 'on-text',
      row: `${OPEN} .os-search-select-item:has(svg)`,
      mark: '.os-search-select-tick svg',
      label: '.os-search-select-label',
    },
  ],
  slots: ['.os-search-select-foot'],
  open: { activate: trigger, shows: popup },
  keyboard: desktopKeyboard,
  phoneKeyboard,
} satisfies ComponentGates;

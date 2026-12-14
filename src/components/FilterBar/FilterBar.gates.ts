import type { ComponentGates } from '../../../gates/density.ts';
import type { ByRole } from '../../../gates/overlay.ts';

const button = (name: string): ByRole => ({ role: 'button', name });
const status = button('Status');
const branch = button('Branch');
const author = button('Author');
const add = button('Add filter');
const mode: ByRole = { role: 'combobox', name: 'Match filters' };
const wide: ByRole = { role: 'toolbar', name: 'Filters' };
const narrow: ByRole = { role: 'toolbar', name: 'Filters, narrow' };
const filterButton: ByRole = { role: 'button', name: 'Filter 4' };
const done: ByRole = { role: 'button', name: 'Done' };

export default {
  density: [
    {
      name: 'FilterBar wide row',
      selector: '.specimen-stack > .os-filter-bar:has(.os-filter-bar-mode)',
      height: 40,
      coarse: { height: 60 },
      phone: { height: 52 },
    },
    {
      name: 'FilterBar wide row at rest: no match mode, so no 44px select to hold the row up',
      selector: '.specimen-stack > .os-filter-bar:not(:has(.os-filter-bar-mode))',
      height: 40,
      coarse: { height: 52 },
      phone: { height: 52 },
    },
    {
      name: 'FilterBar row',
      selector: '.os-filter-bar',
      padding: { left: 16, right: 16, top: 8, bottom: 8 },
      border: 0,
      fontSize: 12,
      lineHeight: 18,
      coarse: { fontSize: 13, lineHeight: 20 },
    },
    {
      name: 'FilterBar count',
      selector: '.os-filter-bar-count',
      fontSize: 12,
      lineHeight: 18,
      coarse: { fontSize: 13, lineHeight: 20 },
    },
    {
      name: 'FilterBar count figure',
      selector: '.os-filter-bar-figure',
      fontWeight: 480,
    },
    {
      name: 'FilterBar add action',
      selector: '.os-filter-bar-add .os-button',
      height: 24,
      coarse: { height: 36 },
      at: ['desktop', 'tablet'],
    },
    {
      name: 'FilterBar match mode',
      selector: '.os-filter-bar-mode .os-select-control',
      height: 24,
      coarse: { height: 44 },
      at: ['desktop', 'tablet'],
    },
    {
      name: 'FilterBar Filter button: none wider than a phone',
      selector: '.os-filter-bar-open',
      height: 0,
      width: 0,
      at: ['desktop', 'tablet'],
    },
    {
      name: 'FilterBar Filter button on a phone: a 36px control, the chips behind it',
      selector: '.os-filter-bar-open',
      height: 36,
      at: ['phone'],
    },
    {
      name: 'FilterBar chip count on the Filter button',
      selector: '.os-filter-bar-badge',
      height: 20,
      fontSize: 13,
      lineHeight: 18,
      at: ['phone'],
    },
    {
      name: 'FilterBar sheet stays shut until the Filter button opens it',
      selector: '.os-filter-bar-sheet',
      height: 0,
      at: ['phone'],
    },
  ],
  align: [
    {
      name: 'FilterBar',
      check: 'bar',
      bar: '.os-filter-bar',
      items: ':scope > :not(.os-filter-bar-count)',
    },
    {
      name: 'FilterBar count on the centre line',
      check: 'bar',
      bar: '.os-filter-bar',
      freeGaps: 'the count sits at the end of the bar on a phone',
    },
    {
      name: 'FilterBar open glyph on its label',
      check: 'on-text',
      row: '.os-filter-bar-open',
      mark: ':scope > svg.os-icon',
      at: ['phone'],
    },
    {
      name: 'FilterBar open badge on its label',
      check: 'on-text',
      row: '.os-filter-bar-open:has(.os-filter-bar-badge)',
      mark: '.os-filter-bar-badge',
      at: ['phone'],
    },
    {
      name: 'FilterBar chip remove glyph centred',
      check: 'centred',
      control: '.os-filter-bar .os-filter-chip-remove',
      at: ['desktop', 'tablet'],
    },
  ],
  keyboard: [
    {
      name: 'the bar is a toolbar',
      expect: { shown: wide },
    },
    {
      name: 'a wide bar stays one 40px row',
      expect: { height: { of: wide, min: 40, max: 40 } },
    },
    {
      name: 'a narrow bar wraps onto more rows',
      expect: { height: { of: narrow, min: 70 } },
    },
    {
      name: 'ArrowRight moves from one chip to the next',
      do: [{ focus: status }, { press: 'ArrowRight' }],
      expect: { focused: branch },
    },
    {
      name: 'ArrowRight moves to the last chip',
      do: [{ press: 'ArrowRight' }],
      expect: { focused: author },
    },
    {
      name: 'ArrowRight moves from the last chip to the add action',
      do: [{ press: 'ArrowRight' }],
      expect: { focused: add },
    },
    {
      name: 'ArrowRight moves on to the match mode',
      do: [{ press: 'ArrowRight' }],
      expect: { focused: mode },
    },
    {
      name: 'ArrowLeft from the add action returns to the last chip',
      do: [{ focus: add }, { press: 'ArrowLeft' }],
      expect: { focused: author },
    },
    {
      name: 'Home moves to the first chip',
      do: [{ press: 'Home' }],
      expect: { focused: status },
    },
    {
      name: 'End moves to the last control',
      do: [{ press: 'End' }],
      expect: { focused: mode },
    },
    {
      name: 'Backspace on a chip removes it',
      do: [{ focus: branch }, { press: 'Backspace' }],
      expect: { hidden: branch },
    },
    {
      name: 'focus moves to the next chip',
      expect: { focused: author },
    },
  ],
  phoneKeyboard: [
    {
      name: 'Enter on the Filter button opens the sheet',
      do: [{ focus: filterButton }, { press: 'Enter' }],
      expect: { shown: done },
    },
    {
      name: 'a scrim tap closes the sheet',
      do: [{ tap: 'scrim' }],
      expect: { hidden: done },
    },
    {
      name: 'the scrim tap clicks nothing under the sheet',
      expect: { pointerClicks: 0 },
    },
    {
      name: 'focus returns to the Filter button',
      expect: { focused: filterButton },
    },
  ],
  guestExceptions: [
    {
      selector: '.os-select-control option',
      props: ['box-sizing'],
      reason:
        "Options are the product's children and the package sets nothing on them. Only base.css on the fixture page makes them border-box; Chrome draws the open list natively either way.",
    },
  ],
} satisfies ComponentGates;

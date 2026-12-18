import type { ComponentGates } from '../../../gates/density.ts';
import type { ByRole } from '../../../gates/overlay.ts';

const box: ByRole = { role: 'textbox', name: 'Message' };
const repo: ByRole = { role: 'combobox', name: 'Repository' };
const start: ByRole = { role: 'button', name: 'Start' };

export default {
  density: [
    {
      name: 'Composer sheet',
      selector: '.os-composer:not([data-variant])',
      border: 0,
      radius: 'sheet',
    },
    {
      name: 'Composer text area',
      selector: '.os-composer:not([data-variant]) .os-composer-input',
      fontSize: 13,
      lineHeight: 20,
      fontWeight: 400,
      border: 0,
      padding: { top: 10, right: 12, bottom: 2, left: 12 },
      coarse: { fontSize: 16 },
    },
    {
      name: 'Composer empty text area',
      selector: '.os-composer:not([data-variant]) .os-composer-input:placeholder-shown',
      height: 40,
      coarse: { height: 48 },
    },
    {
      name: 'Composer foot',
      selector: '.os-composer:not([data-variant]) .os-composer-foot',
      padding: { top: 2, right: 6, bottom: 6, left: 6 },
    },
    {
      name: 'Composer hero text area',
      selector: '.os-composer[data-variant="hero"] .os-composer-input',
      fontSize: 15,
      lineHeight: 22,
      fontWeight: 400,
      border: 0,
      padding: { top: 12, right: 16, bottom: 4, left: 16 },
      coarse: { fontSize: 18 },
    },
    {
      name: 'Composer hero empty text area',
      selector: '.os-composer[data-variant="hero"] .os-composer-input:placeholder-shown',
      height: 64,
      coarse: { height: 80 },
    },
    {
      name: 'Composer hero foot',
      selector: '.os-composer[data-variant="hero"] .os-composer-foot',
      padding: { top: 4, right: 8, bottom: 8, left: 8 },
    },
    {
      name: 'Composer inline box at rest: one row and its 2px padding, more at the end to centre the button',
      selector: '.os-composer[data-variant="inline"]:has(.os-composer-input:placeholder-shown)',
      height: 32,
      border: 0,
      radius: 'sheet',
      padding: { top: 2, right: 4, bottom: 2, left: 2 },
      coarse: { height: 48, padding: { top: 2, right: 6, bottom: 2, left: 2 } },
    },
    {
      name: 'Composer inline text area',
      selector: '.os-composer[data-variant="inline"] .os-composer-input',
      fontSize: 13,
      lineHeight: 20,
      fontWeight: 400,
      border: 0,
      padding: { top: 4, right: 10, bottom: 4, left: 10 },
      coarse: { fontSize: 16, padding: { top: 12, right: 10, bottom: 12, left: 10 } },
    },
    {
      name: 'Composer inline empty text area: a control high, a hit area high under a finger',
      selector: '.os-composer[data-variant="inline"] .os-composer-input:placeholder-shown',
      height: 28,
      coarse: { height: 44 },
    },
    {
      name: 'Composer note',
      selector: '.os-composer-note',
      fontSize: 12,
      lineHeight: 16,
      color: 'muted',
      coarse: { fontSize: 13, lineHeight: 18 },
    },
    {
      name: 'Composer docked: on a phone it sits 8px over the bottom edge of the window',
      selector: '.os-composer[data-dock]',
      bottom: 8,
      at: ['phone'],
    },
  ],
  align: [
    {
      name: 'Composer foot',
      check: 'bar',
      bar: '.os-composer-foot',
      freeGaps: 'the start and the end tools sit at the two ends',
    },
    { name: 'Composer start', check: 'bar', bar: '.os-composer-start' },
    { name: 'Composer end', check: 'bar', bar: '.os-composer-end' },
    {
      name: 'Composer hint key on its text',
      check: 'on-text',
      row: '.os-composer-hint',
      mark: '.os-kbd',
      label: '.os-composer-send',
      at: ['desktop'],
    },
  ],
  keyboard: [
    {
      name: 'the empty box is one line',
      do: [{ focus: box }],
      expect: { height: { of: box, max: 48 } },
    },
    {
      name: 'a new line is only a new line',
      do: [{ type: 'one' }, { press: 'Enter' }, { type: 'two' }, { press: 'Enter' }],
      expect: { submits: 0 },
    },
    {
      name: 'typing more lines grows the box',
      do: [
        { type: 'three' },
        { press: 'Enter' },
        { type: 'four' },
        { press: 'Enter' },
        { type: 'five' },
      ],
      expect: { height: { of: box, min: 112 } },
    },
    {
      name: 'a long text stops growing at the limit',
      do: [{ type: '\n1\n2\n3\n4\n5\n6\n7\n8\n9\n10\n11\n12' }],
      expect: { height: { of: box, max: 240 } },
    },
    {
      name: 'Ctrl+Enter submits the form once',
      do: [{ press: 'Control+Enter' }],
      expect: { submits: 1 },
    },
    {
      name: 'Tab reaches the first footer control',
      do: [{ press: 'Tab' }],
      expect: { focused: repo },
    },
    {
      name: 'Tab reaches the end control next',
      do: [{ press: 'Tab' }],
      expect: { focused: start },
    },
  ],
  states: ['hover', 'focus'],
  slots: ['.os-composer-start', '.os-composer-end'],
  guestExceptions: [
    {
      selector: '.os-select-control option',
      props: ['box-sizing'],
      reason:
        "Options are the product's children and the package sets nothing on them. Only base.css on the fixture page makes them border-box; Chrome draws the open list natively either way.",
    },
  ],
} satisfies ComponentGates;

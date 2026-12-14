import type { ComponentGates } from '../../../gates/density.ts';
import type { ByRole } from '../../../gates/overlay.ts';

const button = (name: string): ByRole => ({ role: 'button', name });
const status = button('Status');
const is = button('is');
const failed = button('Failed');
const removeStatus = button('Remove filter Status');
const sam = button('Sam');
const menu: ByRole = { role: 'menu', name: 'Sam' };

export default {
  density: [
    {
      name: 'FilterChip',
      selector: '.os-filter-chip',
      height: 24,
      fontSize: 12,
      lineHeight: 16,
      radius: 'control',
      coarse: { fontSize: 13, height: 36, lineHeight: 18 },
      phone: { height: 44 },
    },
    {
      name: 'FilterChip segment',
      selector: '.os-filter-chip > button',
      height: 24,
      fontSize: 12,
      lineHeight: 16,
      border: 0,
      coarse: { fontSize: 13, height: 36, lineHeight: 18 },
      phone: { height: 44 },
    },
    {
      name: 'FilterChip property',
      selector: '.os-filter-chip-property',
      padding: { left: 6, right: 6 },
    },
    {
      name: 'FilterChip operator',
      selector: '.os-filter-chip-operator',
      fontWeight: 400,
      padding: { left: 6, right: 6 },
    },
    {
      name: 'FilterChip value',
      selector: '.os-filter-chip-value',
      fontWeight: 480,
      padding: { left: 6, right: 6 },
    },
    {
      name: 'FilterChip remove',
      selector: '.os-filter-chip-remove',
      width: 22,
      height: 24,
      padding: { left: 5, right: 5 },
      coarse: { height: 36, width: 44 },
      phone: { height: 44, width: 44 },
    },
    {
      name: 'FilterChip property glyph',
      selector: '.os-filter-chip-property > svg',
      height: 14,
      width: 14,
      coarse: { height: 16, width: 16 },
    },
    {
      name: 'FilterChip remove glyph',
      selector: '.os-filter-chip-remove > svg',
      height: 12,
      width: 12,
    },
    {
      name: 'FilterChip operator',
      selector: '.os-filter-chip:not([data-disabled]) .os-filter-chip-operator',
      color: 'muted',
    },
    {
      name: 'FilterChip value',
      selector: '.os-filter-chip:not([data-disabled]) .os-filter-chip-value',
      color: 'text',
    },
    {
      name: 'FilterChip disabled',
      selector: '.os-filter-chip[data-disabled] > button',
      color: 'disabled',
    },
  ],
  align: [
    { name: 'FilterChip parts', check: 'bar', bar: '.os-filter-chip' },
    {
      name: 'FilterChip property glyph on its label',
      check: 'on-text',
      row: '.os-filter-chip-property:has(> svg.os-icon)',
      mark: ':scope > svg.os-icon',
    },
    {
      name: 'FilterChip remove glyph centred',
      check: 'centred',
      control: '.os-filter-chip-remove',
    },
  ],
  keyboard: [
    {
      name: 'Tab moves from the property to the operator',
      do: [{ focus: status }, { press: 'Tab' }],
      expect: { focused: is },
    },
    {
      name: 'Tab moves on to the value',
      do: [{ press: 'Tab' }],
      expect: { focused: failed },
    },
    {
      name: 'Tab moves on to the remove button',
      do: [{ press: 'Tab' }],
      expect: { focused: removeStatus },
    },
    {
      name: 'Tab leaves the chip for the next chip',
      do: [{ press: 'Tab' }],
      expect: { focused: button('Branch') },
    },
    {
      name: 'Shift+Tab returns to the remove button',
      do: [{ press: 'Shift+Tab' }],
      expect: { focused: removeStatus },
    },
    {
      name: 'Enter on a segment with a menu opens it',
      do: [{ focus: sam }, { press: 'Enter' }],
      expect: { shown: menu },
    },
    {
      name: 'Escape closes the menu',
      do: [{ press: 'Escape' }],
      expect: { hidden: menu },
    },
    {
      name: 'focus returns to the segment',
      expect: { focused: sam },
    },
    {
      name: 'Delete on a focused chip removes it',
      do: [{ focus: button('matches') }, { press: 'Delete' }],
      expect: { hidden: button('Author') },
    },
    {
      name: 'Backspace on a focused chip removes it',
      do: [{ focus: button('Branch') }, { press: 'Backspace' }],
      expect: { hidden: button('Branch') },
    },
    {
      name: 'Backspace on a chip without a remove button removes nothing',
      do: [{ focus: button('Has coverage') }, { press: 'Backspace' }],
      expect: { shown: button('Has coverage') },
    },
  ],
  states: ['hover', 'pressed', 'focus'],
  parityCells: '.specimen-cell',
} satisfies ComponentGates;

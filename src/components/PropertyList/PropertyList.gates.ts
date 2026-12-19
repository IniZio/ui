import type { ComponentGates } from '../../../gates/density.ts';
import type { ByRole, KeyStep } from '../../../gates/overlay.ts';

const button = (name: string): ByRole => ({ role: 'button', name });
const status = button('Running');
const priority = button('High');
const menu: ByRole = { role: 'menu', name: 'Running' };
const item = (name: string): ByRole => ({ role: 'menuitem', name });

const keyboard: readonly KeyStep[] = [
  {
    name: 'Enter on a value button opens its menu',
    do: [{ focus: status }, { press: 'Enter' }],
    expect: { shown: menu },
  },
  { name: 'focus moves to the first item', expect: { focused: item('Queued') } },
  {
    name: 'ArrowDown moves to the next item',
    do: [{ press: 'ArrowDown' }],
    expect: { focused: item('Running') },
  },
  { name: 'Escape closes the menu', do: [{ press: 'Escape' }], expect: { hidden: menu } },
  { name: 'focus returns to the value button', expect: { focused: status } },
  {
    name: 'Tab moves to the next value button',
    do: [{ press: 'Tab' }],
    expect: { focused: priority },
  },
  {
    name: 'Shift+Tab moves back',
    do: [{ press: 'Shift+Tab' }],
    expect: { focused: status },
  },
  {
    name: 'Space opens the menu',
    do: [{ press: ' ' }],
    expect: { focused: item('Queued') },
  },
  {
    name: 'Enter on an item closes the menu',
    do: [{ press: 'Enter' }],
    expect: { hidden: menu },
  },
  { name: 'focus returns after an item runs', expect: { focused: status } },
];

export default {
  density: [
    {
      name: 'PropertyList row',
      selector: '.os-property-list-row:not([data-lines="2"])',
      height: 32,
      coarse: { height: 44 },
    },
    {
      name: 'PropertyList label',
      selector: '.os-property-list:not([data-labels]) .os-property-list-term',
      width: 72,
      fontSize: 12,
      lineHeight: 16,
      coarse: { fontSize: 13, lineHeight: 18 },
    },
    {
      name: 'PropertyList label, wide',
      selector: '.os-property-list[data-labels="wide"] .os-property-list-term',
      width: 84,
      fontSize: 12,
      lineHeight: 16,
      coarse: { fontSize: 13, lineHeight: 18 },
    },
    {
      name: 'PropertyList value button',
      selector: '.os-property-list-trigger',
      height: 28,
      fontSize: 13,
      lineHeight: 18,
      radius: 'control',
      border: 0,
      padding: { left: 6, right: 4 },
      coarse: { fontSize: 15, height: 36, lineHeight: 20 },
    },
    {
      name: 'PropertyList plain value',
      selector:
        '.os-property-list-row[data-kind="plain"]:not([data-lines="2"]) .os-property-list-value',
      height: 28,
      padding: { left: 6, right: 6 },
      coarse: { height: 36 },
    },
    {
      name: 'PropertyList caret',
      selector: '.os-property-list-caret > svg',
      width: 12,
      height: 12,
    },
  ],
  keyboard,
  states: ['hover', 'pressed', 'focus'],
} satisfies ComponentGates;

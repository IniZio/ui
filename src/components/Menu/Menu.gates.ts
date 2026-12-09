import type { ComponentGates } from '../../../gates/density.ts';
import type { ByRole, KeyStep } from '../../../gates/overlay.ts';

const trigger: ByRole = { role: 'button', name: 'Run actions' };
const menu: ByRole = { role: 'menu', name: 'Run actions' };
const item = (name: string): ByRole => ({ role: 'menuitem', name });
const first = item('Rerun');
const second = item('Pause');
const last = item('Delete run');
const disabled = item('Publish');

const keyboard: readonly KeyStep[] = [
  { name: 'opens on Enter', do: [{ focus: trigger }, { press: 'Enter' }], expect: { shown: menu } },
  { name: 'focus moves to the first item', expect: { focused: first } },
  {
    name: 'ArrowDown moves to the next item',
    do: [{ press: 'ArrowDown' }],
    expect: { focused: second },
  },
  {
    name: 'ArrowUp wraps to the last item',
    do: [{ press: 'ArrowUp' }, { press: 'ArrowUp' }],
    expect: { focused: last },
  },
  {
    name: 'ArrowDown wraps to the first item',
    do: [{ press: 'ArrowDown' }],
    expect: { focused: first },
  },
  { name: 'End moves to the last item', do: [{ press: 'End' }], expect: { focused: last } },
  { name: 'Home moves to the first item', do: [{ press: 'Home' }], expect: { focused: first } },
  {
    name: 'a disabled item takes focus',
    do: [{ press: 'End' }, { press: 'ArrowUp' }],
    expect: { focused: disabled },
  },
  {
    name: 'Enter on a disabled item keeps the menu open',
    do: [{ press: 'Enter' }],
    expect: { shown: menu },
  },
  { name: 'Escape closes', do: [{ press: 'Escape' }], expect: { hidden: menu } },
  { name: 'focus returns to the trigger', expect: { focused: trigger } },
  {
    name: 'ArrowDown on the trigger opens at the first item',
    do: [{ press: 'ArrowDown' }],
    expect: { focused: first },
  },
  { name: 'Escape closes again', do: [{ press: 'Escape' }], expect: { focused: trigger } },
  {
    name: 'ArrowUp on the trigger opens at the last item',
    do: [{ press: 'ArrowUp' }],
    expect: { focused: last },
  },
  {
    name: 'Enter on an item closes',
    do: [{ press: 'Home' }, { press: 'Enter' }],
    expect: { hidden: menu },
  },
  { name: 'focus returns after an item runs', expect: { focused: trigger } },
  { name: 'opens on Space', do: [{ press: ' ' }], expect: { focused: first } },
  { name: 'Space on an item closes', do: [{ press: ' ' }], expect: { hidden: menu } },
  { name: 'opens on Enter again', do: [{ press: 'Enter' }], expect: { focused: first } },
  { name: 'Tab closes', do: [{ press: 'Tab' }], expect: { hidden: menu } },
  { name: 'focus returns after Tab', expect: { focused: trigger } },
  { name: 'opens before an outside click', do: [{ press: 'Enter' }], expect: { focused: first } },
  { name: 'outside click closes', do: [{ click: 'outside' }], expect: { hidden: menu } },
];

export default {
  density: [
    { name: 'Menu popup', selector: '.os-menu-popup', padding: 6, border: 1, radius: 'sheet' },
    {
      name: 'Menu item',
      selector: '.os-menu-item',
      height: 32,
      fontSize: 14,
      lineHeight: 20,
      radius: 'mark',
    },
    {
      name: 'Menu group label',
      selector: '.os-menu-heading',
      fontSize: 12,
      lineHeight: 16,
      fontWeight: 500,
    },
  ],
  open: { activate: trigger, shows: menu },
  keyboard,
} satisfies ComponentGates;

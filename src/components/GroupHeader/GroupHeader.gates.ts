import type { ComponentGates } from '../../../gates/density.ts';
import type { ByRole } from '../../../gates/overlay.ts';

const button = (name: string): ByRole => ({ role: 'button', name });
const cell = (name: string): ByRole => ({ role: 'cell', name });
const toggle = button('Collapse In progress');
const add = button('Add run to In progress');
const rows = [cell('Checkout flow regression'), cell('Refund webhooks')] as const;

export default {
  density: [
    {
      name: 'GroupHeader band',
      selector: '.os-group-header',
      height: 28,
      fontSize: 13,
      lineHeight: 18,
      padding: { left: 16, right: 10 },
      border: 0,
      coarse: { fontSize: 15, height: 44, lineHeight: 20 },
    },
    {
      name: 'GroupHeader name',
      selector: '.os-group-header-name',
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 480,
      coarse: { fontSize: 15, lineHeight: 20 },
    },
    {
      name: 'GroupHeader count',
      selector: '.os-group-header-count',
      fontSize: 12,
      lineHeight: 18,
      fontWeight: 400,
      coarse: { fontSize: 13, lineHeight: 20 },
    },
    {
      name: 'GroupHeader note: small muted text after the count',
      selector: '.os-group-header-note',
      fontSize: 12,
      lineHeight: 18,
      fontWeight: 400,
      color: 'muted',
      coarse: { fontSize: 13, lineHeight: 20 },
    },
    {
      name: 'GroupHeader glyph',
      selector: '.os-group-header-label > svg',
      height: 14,
      width: 14,
      coarse: { height: 16, width: 16 },
    },
    {
      name: 'GroupHeader toggle',
      selector: '.os-group-header-toggle',
      height: 24,
      width: 24,
      radius: 'control',
      coarse: { height: 36, width: 36 },
    },
    {
      name: 'GroupHeader table cell',
      selector: '.os-group-header-cell',
      height: 28,
      padding: 0,
      coarse: { height: 44 },
    },
  ],
  keyboard: [
    {
      name: 'Tab moves from the action to the toggle',
      do: [{ focus: add }, { press: 'Tab' }],
      expect: { focused: toggle },
    },
    {
      name: 'Enter collapses the group and hides its rows',
      do: [{ press: 'Enter' }],
      expect: { hidden: rows[0] },
    },
    {
      name: 'both rows are hidden',
      expect: { hidden: rows[1] },
    },
    {
      name: 'focus stays on the toggle',
      expect: { focused: toggle },
    },
    {
      name: 'Space expands the group and shows its rows',
      do: [{ press: 'Space' }],
      expect: { shown: rows[0] },
    },
    {
      name: 'the second row is shown',
      expect: { shown: rows[1] },
    },
    {
      name: 'Enter on the collapsed list group shows its row',
      do: [{ focus: button('Collapse Canceled') }, { press: 'Enter' }],
      expect: { shown: { role: 'list', name: 'Canceled runs' } },
    },
  ],
  states: ['hover', 'pressed', 'focus'],
  slots: ['.os-group-header-actions'],
} satisfies ComponentGates;

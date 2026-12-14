import type { ComponentGates } from '../../../gates/density.ts';
import type { ByRole } from '../../../gates/overlay.ts';

const trigger: ByRole = { role: 'button', name: 'Run details' };
const sheet: ByRole = { role: 'dialog', name: 'Run details' };
const close: ByRole = { role: 'button', name: 'Close' };
const closeTip: ByRole = { role: 'tooltip', name: 'Close' };
const download: ByRole = { role: 'button', name: 'Download log' };
const rerun: ByRole = { role: 'button', name: 'Rerun' };

export default {
  density: [
    { name: 'Sheet popup', selector: '.os-sheet-popup', padding: 0, border: 0 },
    {
      name: 'Sheet spans the phone with no corner',
      selector: '.os-sheet-popup',
      at: ['phone'],
      width: 390,
      radius: 'flat',
    },
    {
      name: 'Sheet head',
      selector: '.os-sheet-head',
      height: 56,
      padding: { top: 0, right: 12, bottom: 0, left: 20 },
      coarse: { height: 64 },
    },
    {
      name: 'Sheet title',
      selector: '.os-sheet-title',
      fontSize: 16,
      lineHeight: 24,
      fontWeight: 560,
    },
    { name: 'Sheet body', selector: '.os-sheet-body', padding: 20 },
    {
      name: 'Sheet foot',
      selector: '.os-sheet-foot',
      height: 53,
      padding: { top: 12, right: 20, bottom: 12, left: 20 },
      coarse: { height: 61 },
    },
  ],
  align: [
    {
      name: 'Sheet close glyph centred',
      check: 'centred',
      control: '.os-sheet-head .os-icon-button',
    },
    {
      name: 'Sheet head',
      check: 'bar',
      bar: '.os-sheet-head',
      freeGaps: 'the title and the close button sit at the two ends',
    },
    { name: 'Sheet foot', check: 'bar', bar: '.os-sheet-foot' },
  ],
  open: { activate: trigger, shows: sheet },
  keyboard: [
    {
      name: 'opens on Enter',
      do: [{ focus: trigger }, { press: 'Enter' }],
      expect: { shown: sheet },
    },
    { name: 'focus moves in', expect: { focusIn: sheet } },
    { name: 'opening shows no tooltip', expect: { hidden: closeTip } },
    {
      name: 'Close shows its label on focus',
      do: [{ focus: close }],
      expect: { shown: closeTip },
    },
    {
      name: 'the label hides when focus leaves',
      do: [{ press: 'Tab' }],
      expect: { hidden: closeTip },
    },
    { name: 'Tab wraps', do: [{ focus: rerun }, { press: 'Tab' }], expect: { focused: close } },
    {
      name: 'Shift+Tab wraps',
      do: [{ focus: close }, { press: 'Shift+Tab' }],
      expect: { focused: rerun },
    },
    { name: 'a click inside keeps it open', do: [{ click: 'outside' }], expect: { shown: sheet } },
    { name: 'Escape closes', do: [{ press: 'Escape' }], expect: { hidden: sheet } },
    { name: 'focus returns to the trigger', expect: { focused: trigger } },
    { name: 'opens again on Enter', do: [{ press: 'Enter' }], expect: { shown: sheet } },
    {
      name: 'Close closes',
      do: [{ focus: close }, { press: 'Enter' }],
      expect: { hidden: sheet },
    },
    {
      name: 'opens from the trigger',
      do: [{ focus: trigger }, { press: 'Enter' }],
      expect: { shown: sheet },
    },
    {
      name: 'Download log closes',
      do: [{ focus: download }, { press: 'Enter' }],
      expect: { hidden: sheet },
    },
  ],
  slots: ['.os-sheet-body', '.os-sheet-foot'],
  hitAreaExceptions: [
    {
      selector: '.os-sheet-body a:not([class^="os-"])',
      reason: 'A link the product passes into the body slot. The product sizes its own content.',
    },
  ],
} satisfies ComponentGates;

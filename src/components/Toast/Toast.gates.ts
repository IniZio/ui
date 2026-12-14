import type { ComponentGates } from '../../../gates/density.ts';
import type { ByRole } from '../../../gates/overlay.ts';

const button = (name: string): ByRole => ({ role: 'button', name });
const trigger = button('Show notifications');
const stack = { role: 'region', name: 'Notifications' } as const satisfies ByRole;
const undo = button('Undo');
const review = button('Review');
const viewLog = button('View log');
const dismissRun = button('Dismiss Run queued');
const dismissInfo = button('Dismiss Maintenance starts at 22:00 UTC.');
const dismissDeploy = button('Dismiss The deploy to production failed.');
const timedTrigger = button('Show timed notification');
const dismissSaved = { role: 'button', name: 'Dismiss Settings saved.' } as const;

export default {
  density: [
    {
      name: 'Toast surface',
      selector: '.os-toast',
      padding: { top: 10, bottom: 10 },
      border: 0,
      radius: 'sheet',
      fontSize: 13,
      lineHeight: 18,
      coarse: { fontSize: 15, lineHeight: 20 },
    },
    {
      name: 'Toast action',
      selector: '.os-toast-action',
      height: 24,
      fontWeight: 480,
      radius: 'control',
      coarse: { height: 36 },
    },
    {
      name: 'Toast glyph',
      selector: '.os-toast > svg:not([popover]:not(:popover-open) *)',
      height: 14,
      coarse: { height: 16 },
    },
    {
      name: 'Toast stack spans the phone 8px in from the sides and sits 8px above the save bar',
      selector: '.os-toast-viewport:not([popover]:not(:popover-open))',
      at: ['phone'],
      width: 374,
      bottom: 64,
    },
    {
      name: 'Toast ok glyph',
      selector: '.os-toast[data-tone="ok"] > svg:not([popover]:not(:popover-open) *)',
      color: 'ok',
    },
    {
      name: 'Toast info glyph',
      selector: '.os-toast[data-tone="info"] > svg:not([popover]:not(:popover-open) *)',
      color: 'info',
    },
    {
      name: 'Toast warn glyph',
      selector: '.os-toast[data-tone="warn"] > svg:not([popover]:not(:popover-open) *)',
      color: 'warn',
    },
    {
      name: 'Toast bad glyph',
      selector: '.os-toast[data-tone="bad"] > svg:not([popover]:not(:popover-open) *)',
      color: 'bad',
    },
  ],
  align: [
    {
      name: 'Toast glyph on its text',
      check: 'on-text',
      row: '.os-toast',
      mark: ':scope > svg.os-icon',
      label: '.os-toast-text',
    },
    {
      name: 'Toast action on its text',
      check: 'on-text',
      row: '.os-toast:has(.os-toast-action)',
      mark: '.os-toast-action',
      label: '.os-toast-text',
    },
    {
      name: 'Toast close on its text',
      check: 'on-text',
      row: '.os-toast',
      mark: '.os-toast-close',
      label: '.os-toast-text',
    },
    { name: 'Toast close glyph centred', check: 'centred', control: '.os-toast-close' },
  ],
  open: { activate: trigger, shows: viewLog },
  keyboard: [
    {
      name: 'opens on Enter',
      do: [{ focus: trigger }, { press: 'Enter' }],
      expect: { shown: viewLog },
    },
    { name: 'the trigger keeps focus', expect: { focused: trigger } },
    {
      name: 'Escape closes the focused toast',
      do: [{ focus: dismissRun }, { press: 'Escape' }],
      expect: { hidden: undo },
    },
    { name: 'focus moves to the next toast', expect: { focusIn: stack } },
    { name: 'the other toasts stay', expect: { shown: viewLog } },
    {
      name: 'the close button closes its toast',
      do: [{ focus: dismissInfo }, { press: 'Enter' }],
      expect: { hidden: dismissInfo },
    },
    {
      name: 'the action closes its toast',
      do: [{ focus: review }, { press: 'Enter' }],
      expect: { hidden: review },
    },
    { name: 'the last toast is still shown', expect: { shown: viewLog } },
    {
      name: 'closing the last toast hides the stack',
      do: [{ focus: dismissDeploy }, { press: 'Enter' }],
      expect: { hidden: viewLog },
    },
    {
      name: 'the timer hides the stack after its time',
      do: [{ focus: timedTrigger }, { press: 'Enter' }, { wait: 5600 }],
      expect: { timedOut: dismissSaved, after: 5000 },
    },
    {
      name: 'hover holds the timer',
      do: [
        { focus: timedTrigger },
        { press: 'Enter' },
        { hover: 'corner' },
        { wait: 2000 },
        { hover: timedTrigger },
        { wait: 5600 },
      ],
      expect: { timedOut: dismissSaved, after: 5000 },
    },
    {
      name: 'focus holds the timer',
      do: [
        { focus: timedTrigger },
        { press: 'Enter' },
        { press: 'Tab' },
        { wait: 2000 },
        { focus: timedTrigger },
        { wait: 5600 },
      ],
      expect: { timedOut: dismissSaved, after: 5000 },
    },
    {
      name: 'opens again on Enter',
      do: [{ focus: trigger }, { press: 'Enter' }],
      expect: { shown: viewLog },
    },
  ],
} satisfies ComponentGates;

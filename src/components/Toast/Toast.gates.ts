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

export default {
  density: [
    {
      name: 'Toast surface',
      selector: '.os-toast',
      padding: { top: 6, bottom: 6 },
      border: 0,
      radius: 'float',
      fontSize: 13,
      lineHeight: 18,
    },
    {
      name: 'Toast action',
      selector: '.os-toast-action',
      height: 26,
      fontWeight: 500,
      radius: 'control',
    },
    { name: 'Toast glyph', selector: '.os-toast > svg', height: 14 },
  ],
  open: { activate: trigger, shows: viewLog },
  keyboard: [
    {
      name: 'opens on Enter under a resting pointer',
      do: [{ hover: 'corner' }, { focus: trigger }, { press: 'Enter' }],
      expect: { shown: viewLog },
    },
    { name: 'the trigger keeps focus', expect: { focused: trigger } },
    {
      name: 'Escape closes the focused toast',
      do: [{ focus: dismissRun }, { press: 'Escape' }],
      expect: { hidden: undo },
    },
    { name: 'focus moves to the next toast', expect: { focusIn: stack } },
    {
      name: 'focus holds the timer',
      do: [{ hover: 'outside' }, { wait: 5600 }],
      expect: { shown: viewLog },
    },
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
      name: 'opens again on Enter',
      do: [{ hover: 'corner' }, { focus: trigger }, { press: 'Enter' }],
      expect: { shown: viewLog },
    },
    {
      name: 'hover holds the timer',
      do: [{ wait: 5600 }],
      expect: { shown: viewLog },
    },
    {
      name: 'the timer runs out after the pointer leaves',
      do: [{ hover: trigger }, { wait: 5600 }],
      expect: { hidden: viewLog },
    },
  ],
} satisfies ComponentGates;

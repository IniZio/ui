import type { ComponentGates } from '../../../gates/density.ts';
import type { ByRole } from '../../../gates/overlay.ts';

const trigger: ByRole = { role: 'button', name: 'Delete project' };
const dialog: ByRole = { role: 'dialog', name: 'Delete project?' };
const cancel: ByRole = { role: 'button', name: 'Cancel' };
const remove: ByRole = { role: 'button', name: 'Delete' };

export default {
  density: [
    {
      name: 'Dialog popup',
      selector: '.os-dialog-popup',
      padding: 20,
      border: 0,
      radius: 'modal',
    },
    { name: 'Dialog foot', selector: '.os-dialog-actions', height: 48, coarse: { height: 56 } },
  ],
  open: { activate: trigger, shows: dialog },
  keyboard: [
    {
      name: 'opens on Enter',
      do: [{ focus: trigger }, { press: 'Enter' }],
      expect: { shown: dialog },
    },
    { name: 'focus moves in', expect: { focusIn: dialog } },
    { name: 'Tab wraps', do: [{ focus: remove }, { press: 'Tab' }], expect: { focused: cancel } },
    {
      name: 'Shift+Tab wraps',
      do: [{ focus: cancel }, { press: 'Shift+Tab' }],
      expect: { focused: remove },
    },
    { name: 'Escape closes', do: [{ press: 'Escape' }], expect: { hidden: dialog } },
    { name: 'focus returns to the trigger', expect: { focused: trigger } },
    { name: 'opens again on Enter', do: [{ press: 'Enter' }], expect: { shown: dialog } },
    { name: 'outside click closes', do: [{ click: 'outside' }], expect: { hidden: dialog } },
    {
      name: 'opens from the trigger',
      do: [{ focus: trigger }, { press: 'Enter' }],
      expect: { shown: dialog },
    },
    {
      name: 'Cancel closes',
      do: [{ focus: cancel }, { press: 'Enter' }],
      expect: { hidden: dialog },
    },
  ],
  slots: ['.os-dialog-text', '.os-dialog-actions'],
} satisfies ComponentGates;

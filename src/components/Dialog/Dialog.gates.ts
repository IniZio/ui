import type { ComponentGates } from '../../../gates/density.ts';
import type { ByRole } from '../../../gates/overlay.ts';

const trigger: ByRole = { role: 'button', name: 'Delete project' };
const dialog: ByRole = { role: 'dialog', name: 'Delete project?' };
const cancel: ByRole = { role: 'button', name: 'Cancel' };
const remove: ByRole = { role: 'button', name: 'Delete' };
const field: ByRole = { role: 'textbox', name: 'Project name' };

export default {
  density: [
    {
      name: 'Dialog popup',
      selector: '.os-dialog-popup',
      padding: 20,
      border: 0,
      radius: 'modal',
      phone: { padding: { top: 32, right: 20, bottom: 20, left: 20 } },
    },
    {
      name: 'Dialog sheet spans the phone and sits on its bottom edge',
      selector: '.os-dialog-popup',
      at: ['phone'],
      width: 390,
      bottom: 0,
      radius: 'modal',
    },
    {
      name: 'Dialog sheet grabber',
      selector: '.os-dialog-popup',
      at: ['phone'],
      pseudo: '::after',
      width: 36,
      height: 4,
    },
    {
      name: 'Dialog sheet actions clear the bottom edge',
      selector: '.os-dialog-actions',
      at: ['phone'],
      padding: { top: 10, bottom: 12 },
      bottom: 0,
    },
    {
      name: 'Dialog sheet actions share the row',
      selector: '.os-dialog-actions > .os-button',
      at: ['phone'],
      width: 173,
    },
    {
      name: 'Dialog body field fills the body',
      selector: '.os-dialog-body > .os-input',
      width: 400,
      phone: { width: 350 },
    },
    {
      name: 'Dialog sheet body holds a gutter for the focus ring',
      selector: '.os-dialog-body',
      padding: 0,
      phone: { padding: 4 },
    },
    {
      name: 'Dialog hint',
      selector: '.os-dialog-hint',
      fontSize: 12,
      lineHeight: 16,
      color: 'muted',
      coarse: { fontSize: 13, lineHeight: 18, width: 0, height: 0 },
    },
    {
      name: 'Dialog foot',
      selector: '.os-dialog-actions',
      height: 48,
      coarse: { height: 56 },
      phone: { height: 58 },
    },
  ],
  align: [
    { name: 'Dialog actions', check: 'bar', bar: '.os-dialog-actions' },
    {
      name: 'Dialog hint key on its text',
      check: 'on-text',
      row: '.os-dialog-hint:has(.os-kbd)',
      mark: '.os-kbd',
      at: ['desktop'],
    },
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
  phoneKeyboard: [
    {
      name: 'opens on Enter',
      do: [{ focus: trigger }, { press: 'Enter' }],
      expect: { shown: dialog },
    },
    { name: 'focus moves in', expect: { focusIn: dialog } },
    {
      name: 'the focus ring of the full-width field shows whole in the scrolling body',
      do: [{ focus: field }],
      expect: { ringInside: field },
    },
    { name: 'Tab wraps', do: [{ focus: remove }, { press: 'Tab' }], expect: { focused: cancel } },
    {
      name: 'Shift+Tab wraps',
      do: [{ focus: cancel }, { press: 'Shift+Tab' }],
      expect: { focused: remove },
    },
    { name: 'Escape closes', do: [{ press: 'Escape' }], expect: { hidden: dialog } },
    { name: 'focus returns to the trigger', expect: { focused: trigger } },
    { name: 'opens again on Enter', do: [{ press: 'Enter' }], expect: { shown: dialog } },
    { name: 'a scrim tap closes', do: [{ tap: 'scrim' }], expect: { hidden: dialog } },
    { name: 'focus returns after the scrim tap', expect: { focused: trigger } },
  ],
  slots: ['.os-dialog-text', '.os-dialog-actions'],
} satisfies ComponentGates;

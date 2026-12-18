import type { ComponentGates } from '../../../gates/density.ts';
import type { ByRole } from '../../../gates/overlay.ts';

const bar: ByRole = { role: 'toolbar', name: 'Selection' };
const clear: ByRole = { role: 'button', name: 'Clear selection' };
const copy: ByRole = { role: 'button', name: 'Copy links' };
const download: ByRole = { role: 'button', name: 'Download' };
const trash: ByRole = { role: 'button', name: 'Move to Trash' };
const header: ByRole = { role: 'toolbar', name: 'Header selection' };
const toggle: ByRole = { role: 'button', name: 'Toggle sidebar' };
const clearAll: ByRole = { role: 'button', name: 'Clear all' };
const share: ByRole = { role: 'button', name: 'Share' };
const remove: ByRole = { role: 'button', name: 'Delete' };

export default {
  density: [
    {
      name: 'SelectionBar row: the filter row box',
      selector: '.os-selection-bar[data-variant="row"]',
      height: 40,
      padding: { left: 16, right: 16, top: 8, bottom: 8 },
      border: 0,
      coarse: { height: 52 },
    },
    {
      name: 'SelectionBar bar: the page header box, as a pane TopBar with a fixed edge',
      selector: '.os-selection-bar[data-variant="bar"]',
      height: 48,
      padding: { left: 10, right: 16, top: 0, bottom: 0 },
      phone: { padding: { left: 8, right: 8, top: 0, bottom: 0 } },
      border: 0,
      background: 'raised',
    },
    {
      name: 'SelectionBar bar start toggle',
      selector: '.os-selection-bar-start .os-icon-button',
      height: 28,
      width: 28,
      coarse: { height: 36, width: 36 },
    },
    {
      name: 'SelectionBar count',
      selector: '.os-selection-bar-count',
      fontSize: 13,
      lineHeight: 20,
      fontWeight: 480,
      coarse: { fontSize: 15 },
    },
    {
      name: 'SelectionBar clear button',
      selector: '.os-selection-bar > .os-icon-button',
      height: 24,
      width: 24,
      coarse: { height: 36, width: 36 },
    },
    {
      name: 'SelectionBar action',
      selector: '.os-selection-bar-actions .os-button',
      height: 24,
      coarse: { height: 36 },
    },
    {
      name: 'SelectionBar danger action: danger text, no raised box',
      selector: '.os-selection-bar-actions .os-button[data-variant="danger"]',
      height: 24,
      color: 'bad',
      coarse: { height: 36 },
    },
    {
      name: 'SelectionBar action on a phone: its glyph alone in a control square',
      selector: '.os-selection-bar-actions .os-button',
      at: ['phone'],
      width: 36,
      height: 36,
    },
  ],
  align: [
    {
      name: 'SelectionBar bar',
      check: 'bar',
      bar: '.os-selection-bar',
      freeGaps: 'the bulk actions sit at the far end of the bar',
    },
    { name: 'SelectionBar actions', check: 'bar', bar: '.os-selection-bar-actions' },
    { name: 'SelectionBar bar start', check: 'bar', bar: '.os-selection-bar-start' },
    {
      name: 'SelectionBar start glyph centred',
      check: 'centred',
      control: '.os-selection-bar-start .os-icon-button',
    },
    {
      name: 'SelectionBar clear glyph centred',
      check: 'centred',
      control: '.os-selection-bar > .os-icon-button',
    },
    {
      name: 'SelectionBar action glyph on its label',
      check: 'on-text',
      row: '.os-selection-bar-actions .os-button:has(> svg.os-icon)',
      mark: ':scope > svg.os-icon',
      at: ['desktop', 'tablet'],
    },
    {
      name: 'SelectionBar collapsed action glyph centred',
      check: 'centred',
      control: '.os-selection-bar-actions .os-button:has(> svg.os-icon)',
      at: ['phone'],
    },
  ],
  keyboard: [
    { name: 'the bar is a toolbar', expect: { shown: bar } },
    {
      name: 'ArrowRight moves from clear to the first action',
      do: [{ focus: clear }, { press: 'ArrowRight' }],
      expect: { focused: copy },
    },
    {
      name: 'ArrowRight moves to the next action',
      do: [{ press: 'ArrowRight' }],
      expect: { focused: download },
    },
    { name: 'End moves to the last action', do: [{ press: 'End' }], expect: { focused: trash } },
    {
      name: 'ArrowRight stops at the last action',
      do: [{ press: 'ArrowRight' }],
      expect: { focused: trash },
    },
    { name: 'Home moves to clear', do: [{ press: 'Home' }], expect: { focused: clear } },
    {
      name: 'ArrowLeft stops at clear',
      do: [{ press: 'ArrowLeft' }],
      expect: { focused: clear },
    },
    { name: 'the bar form is a toolbar', expect: { shown: header } },
    {
      name: 'the bar form: ArrowRight moves from the start slot to clear',
      do: [{ focus: toggle }, { press: 'ArrowRight' }],
      expect: { focused: clearAll },
    },
    {
      name: 'the bar form: ArrowRight moves to the first action',
      do: [{ press: 'ArrowRight' }],
      expect: { focused: share },
    },
    {
      name: 'the bar form: End moves to the last action',
      do: [{ press: 'End' }],
      expect: { focused: remove },
    },
    {
      name: 'the bar form: Home moves to the start slot',
      do: [{ press: 'Home' }],
      expect: { focused: toggle },
    },
    {
      name: 'the bar form: ArrowLeft stops at the start slot',
      do: [{ press: 'ArrowLeft' }],
      expect: { focused: toggle },
    },
  ],
} satisfies ComponentGates;

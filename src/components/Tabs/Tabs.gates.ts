import type { ComponentGates } from '../../../gates/density.ts';
import type { ByRole } from '../../../gates/overlay.ts';

const tab = (name: string): ByRole => ({ role: 'tab', name });
const panel = (name: string): ByRole => ({ role: 'tabpanel', name });

export default {
  density: [
    {
      name: 'Tabs underline list: no inset wider than a phone; on a phone 4px over and under, so a row that scrolls keeps each 44px hit area',
      selector: ".os-tabs:not([data-variant='segmented']) > .os-tabs-list",
      padding: { top: 0, bottom: 0 },
      phone: { padding: { top: 4, bottom: 4 } },
    },
    {
      name: 'Theme list: fill="narrow" spans the 358px row of a phone',
      selector: '.os-tabs[data-fill="narrow"] > .os-tabs-list',
      width: 358,
      at: ['phone'],
    },
    {
      name: 'Tab rest',
      selector: '.os-tabs[data-variant="underline"] .os-tabs-tab[data-state="rest"]',
      height: 28,
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 400,
      border: 0,
      radius: 'control',
      coarse: { height: 36, fontSize: 15, lineHeight: 20 },
    },
    {
      name: 'Tab selected',
      selector: '.os-tabs[data-variant="underline"] .os-tabs-tab[aria-selected="true"]',
      height: 28,
      fontWeight: 400,
      coarse: { height: 36 },
    },
    {
      name: 'Segmented track',
      selector: '.os-tabs[data-variant="segmented"]:not([data-size]) .os-tabs-list',
      height: 28,
      padding: 2,
      radius: 'sheet',
      coarse: { height: 44 },
    },
    {
      name: 'Small segmented track: the small control height, 36px under a finger',
      selector: '.os-tabs[data-size="sm"] .os-tabs-list',
      height: 24,
      padding: 2,
      coarse: { height: 36 },
    },
    {
      name: 'Extra small segmented track, for a StatusBar',
      selector: '.os-tabs[data-size="xs"] .os-tabs-list',
      height: 20,
      padding: 1,
    },
    {
      name: 'Extra small segment: 18px tall, 11px text, 20px wide at least',
      selector: '.os-tabs[data-size="xs"] .os-tabs-tab',
      height: 18,
      fontSize: 11,
      lineHeight: 16,
      fontWeight: 480,
    },
    {
      name: 'Extra small segment hit area: 24px tall, 44px under a finger',
      selector: '.os-tabs[data-size="xs"] .os-tabs-tab',
      pseudo: '::before',
      height: 24,
      coarse: { height: 44 },
    },
    {
      name: 'Tab with a count',
      selector: '.os-tabs[data-variant="underline"] .os-tabs-tab:has(.os-tabs-count)',
      height: 28,
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 400,
      radius: 'control',
      coarse: { height: 36, fontSize: 15, lineHeight: 20 },
    },
    {
      name: 'Segment in a filled list',
      selector: '.os-tabs[data-fill] .os-tabs-tab',
      height: 24,
      fontSize: 13,
      lineHeight: 18,
      radius: 'control',
      coarse: { height: 40, fontSize: 15, lineHeight: 20 },
    },
    {
      name: 'Segment with a count',
      selector: '.os-tabs[data-variant="segmented"] .os-tabs-tab:has(.os-tabs-count)',
      height: 24,
      fontSize: 13,
      lineHeight: 18,
      radius: 'control',
      coarse: { height: 40, fontSize: 15, lineHeight: 20 },
    },
    {
      name: 'Tab count',
      selector: '.os-tabs .os-tabs-count',
      fontSize: 12,
      lineHeight: 18,
      fontWeight: 400,
      color: 'muted',
      coarse: { fontSize: 13, lineHeight: 20 },
    },
    {
      name: 'Segment',
      selector: '.os-tabs[data-variant="segmented"] .os-tabs-tab[data-state="rest"]',
      height: 24,
      fontSize: 13,
      lineHeight: 18,
      radius: 'control',
      coarse: { height: 40, fontSize: 15, lineHeight: 20 },
    },
    {
      name: 'Tab rest colour',
      selector: '.os-tabs-tab[data-state="rest"]',
      color: 'muted',
    },
    {
      name: 'Tab selected colour',
      selector: '.os-tabs[data-variant="underline"] .os-tabs-tab[aria-selected="true"]',
      color: 'text',
    },
    {
      name: 'Segment selected colour',
      selector: '.os-tabs[data-variant="segmented"] .os-tabs-tab[aria-selected="true"]',
      color: 'ink',
    },
    {
      name: 'Tab disabled',
      selector: '.os-tabs-tab[data-state="disabled"]',
      color: 'disabled',
    },
  ],
  align: [
    { name: 'Tabs list', check: 'bar', bar: '.os-tabs-list' },
    {
      name: 'Tabs count on its label',
      check: 'on-text',
      row: '.os-tabs-tab:has(.os-tabs-count)',
      mark: '.os-tabs-count',
    },
  ],
  keyboard: [
    {
      name: 'ArrowRight moves focus to the next tab',
      do: [{ focus: tab('Selected') }, { press: 'ArrowRight' }],
      expect: { focused: tab('Rest') },
    },
    {
      name: 'moving focus does not select',
      expect: { shown: panel('Selected') },
    },
    {
      name: 'Enter selects the focused tab',
      do: [{ press: 'Enter' }],
      expect: { shown: panel('Rest') },
    },
    {
      name: 'the old panel is hidden',
      expect: { hidden: panel('Selected') },
    },
    {
      name: 'ArrowLeft returns to the first tab',
      do: [{ press: 'ArrowLeft' }],
      expect: { focused: tab('Selected') },
    },
    {
      name: 'ArrowLeft wraps to the last tab',
      do: [{ press: 'ArrowLeft' }],
      expect: { focused: tab('Disabled') },
    },
    {
      name: 'ArrowRight wraps to the first tab',
      do: [{ press: 'ArrowRight' }],
      expect: { focused: tab('Selected') },
    },
    {
      name: 'End moves to the last tab',
      do: [{ press: 'End' }],
      expect: { focused: tab('Disabled') },
    },
    {
      name: 'Enter on a disabled tab selects nothing',
      do: [{ press: 'Enter' }],
      expect: { hidden: panel('Disabled') },
    },
    {
      name: 'Home moves to the first tab',
      do: [{ press: 'Home' }],
      expect: { focused: tab('Selected') },
    },
    {
      name: 'Space selects the focused tab',
      do: [{ press: 'ArrowRight' }, { press: 'ArrowRight' }, { press: 'Space' }],
      expect: { shown: panel('Hover') },
    },
  ],
  phoneKeyboard: [
    {
      name: 'a row of tabs wider than a phone scrolls sideways',
      expect: { scrollsX: { role: 'tablist', name: 'Inbox views' } },
    },
  ],
  states: ['hover', 'pressed', 'focus'],
  slots: ['.os-tabs-panel'],
} satisfies ComponentGates;

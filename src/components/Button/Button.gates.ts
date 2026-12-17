import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Button collapsed to its glyph on a phone',
      selector: '.os-button[data-collapse]',
      width: 36,
      height: 36,
      padding: 0,
      at: ['phone'],
    },
    {
      name: 'Button md',
      selector: '.os-button[data-variant="default"][data-size="md"][data-state="rest"]',
      height: 28,
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 480,
      border: 0,
      radius: 'control',
      coarse: { height: 36, fontSize: 15, lineHeight: 20 },
    },
    {
      name: 'Button md side padding',
      selector:
        '.os-button[data-variant="default"][data-size="md"][data-state="rest"]:not([data-icon-only])',
      padding: { left: 10, right: 10 },
      coarse: { padding: { left: 12, right: 12 } },
    },
    {
      name: 'Button sm',
      selector: '.os-button[data-variant="default"][data-size="sm"][data-state="rest"]',
      height: 24,
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 480,
      border: 0,
      radius: 'control',
      coarse: { height: 36, fontSize: 15, lineHeight: 20 },
    },
    {
      name: 'Button inline has no box',
      selector: '.os-button[data-variant="inline"][data-state="rest"]',
      padding: 0,
      border: 0,
      fontSize: 13,
      fontWeight: 400,
      coarse: { fontSize: 15 },
    },
    {
      name: 'Button default',
      selector: '.os-button[data-variant="default"][data-state="rest"]',
      color: 'text',
    },
    {
      name: 'Button quiet',
      selector: '.os-button[data-variant="quiet"][data-state="rest"]',
      fontWeight: 400,
      color: 'muted',
    },
    {
      name: 'Button primary',
      selector: '.os-button[data-variant="primary"][data-state="rest"]',
      color: 'on-primary',
    },
    {
      name: 'Button danger',
      selector: '.os-button[data-variant="danger"][data-state="rest"]',
      color: 'bad',
    },
    {
      name: 'Button destructive',
      selector: '.os-button[data-variant="destructive"][data-state="rest"]',
      color: 'on-bad',
    },
    {
      name: 'Button disabled',
      selector: '.os-button[data-state="disabled"]',
      color: 'disabled',
    },
    {
      name: 'Button busy',
      selector: '.os-button[data-variant="default"][data-size="md"][data-state="busy"]',
      height: 28,
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 480,
      border: 0,
      radius: 'control',
      coarse: { height: 36, fontSize: 15, lineHeight: 20 },
    },
    {
      name: 'Button busy glyph',
      selector: '.os-button[data-state="busy"] > svg',
      height: 14,
      coarse: { height: 16 },
    },
    {
      name: 'Button primary fill',
      selector: '.os-button[data-variant="primary"][data-state="rest"]',
      background: 'primary',
    },
    {
      name: 'Button accent',
      selector: '.os-button[data-variant="accent"][data-state="rest"]',
      color: 'on-accent',
    },
    {
      name: 'Button accent fill',
      selector: '.os-button[data-variant="accent"][data-state="rest"]',
      background: 'accent-fill',
    },
    {
      name: 'Button destructive fill',
      selector: '.os-button[data-variant="destructive"][data-state="rest"]',
      background: 'bad-fill',
    },
  ],
  align: [
    {
      name: 'Button glyph on its label',
      check: 'on-text',
      row: '.os-button:not([data-collapse]):has(> svg.os-icon)',
      mark: ':scope > svg.os-icon',
    },
    {
      name: 'Button collapsing glyph on its label',
      check: 'on-text',
      row: '.os-button[data-collapse]:has(> svg.os-icon)',
      mark: ':scope > svg.os-icon',
      at: ['desktop', 'tablet'],
    },
    {
      name: 'Button collapsed glyph centred',
      check: 'centred',
      control: '.os-button[data-collapse]:has(> svg.os-icon)',
      at: ['phone'],
    },
  ],
  states: ['hover', 'pressed', 'focus'],
  guestExceptions: [
    {
      selector: '.os-button[data-variant="inline"]',
      props: [
        'color',
        'font-family',
        'font-size',
        'font-weight',
        'line-height',
        'letter-spacing',
        'height',
      ],
      reason:
        'An inline button takes the type and colour of the sentence it sits in, so in a host sentence it reads as that sentence does, by design.',
    },
  ],
} satisfies ComponentGates;

import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Section frame',
      selector: '.os-section',
      padding: 4,
      border: 0,
      radius: 'pane',
    },
    {
      name: 'Section head',
      selector: '.os-section-head:not(:has(.os-section-description))',
      height: 28,
      padding: { left: 8, right: 8 },
      coarse: { height: 44 },
    },
    {
      name: 'Section title',
      selector: '.os-section-title',
      fontSize: 12,
      lineHeight: 16,
      coarse: { fontSize: 13, lineHeight: 18 },
    },
    {
      name: 'Section description',
      selector: '.os-section-description',
      fontSize: 12,
      lineHeight: 16,
      coarse: { fontSize: 13, lineHeight: 18 },
    },
    {
      name: 'Section card',
      selector: '.os-section-body',
      padding: { left: 16, right: 16 },
      border: 0,
      radius: 'sheet',
      phone: { padding: { left: 12, right: 12 } },
    },
    {
      name: 'Section status slot, the card column: no inset or edge of its own',
      selector: '.os-section-status',
      padding: 0,
      border: 0,
    },
    {
      name: 'Section status banner, the card corner: concentric with the frame',
      selector: '.os-section-status > .os-banner',
      border: 0,
      radius: 'sheet',
    },
    {
      name: 'Section title',
      selector: '.os-section[data-tone="default"] .os-section-title',
      color: 'muted',
    },
    {
      name: 'Section danger title',
      selector: '.os-section[data-tone="danger"] .os-section-title',
      color: 'bad',
    },
  ],
  slots: ['.os-section-body', '.os-section-actions', '.os-section-status'],
} satisfies ComponentGates;

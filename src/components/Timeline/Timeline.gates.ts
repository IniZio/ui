import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Timeline default row',
      selector: '.os-timeline[data-density="default"] .os-timeline-item',
      height: 32,
      padding: { top: 6, bottom: 6 },
      coarse: { height: 48 },
    },
    {
      name: 'Timeline compact row',
      selector: '.os-timeline[data-density="compact"] .os-timeline-item',
      height: 28,
      padding: { top: 4, bottom: 4 },
      coarse: { height: 48 },
    },
    {
      name: 'Timeline lead',
      selector: '.os-timeline-lead',
      width: 20,
      height: 20,
      coarse: { height: 24, width: 24 },
    },
    {
      name: 'Timeline glyph disc',
      selector: '.os-timeline-glyph',
      width: 20,
      height: 20,
      border: 0,
      coarse: { height: 24, width: 24 },
    },
    {
      name: 'Timeline glyph',
      selector: '.os-timeline-glyph > svg',
      width: 14,
      height: 14,
      coarse: { height: 16, width: 16 },
    },
    {
      name: 'Timeline default text',
      selector: '.os-timeline[data-density="default"] .os-timeline-text',
      fontSize: 13,
      lineHeight: 20,
      coarse: { fontSize: 15 },
    },
    {
      name: 'Timeline compact text',
      selector: '.os-timeline[data-density="compact"] .os-timeline-text',
      fontSize: 13,
      lineHeight: 18,
      coarse: { fontSize: 15, lineHeight: 20 },
    },
    {
      name: 'Timeline time',
      selector: '.os-timeline[data-density="default"] .os-timeline-time',
      fontSize: 12,
      lineHeight: 20,
      coarse: { fontSize: 13 },
    },
    {
      name: 'Timeline bad glyph',
      selector: '.os-timeline-glyph[data-tone="bad"]',
      color: 'bad',
    },
    {
      name: 'Timeline info glyph',
      selector: '.os-timeline-glyph[data-tone="info"]',
      color: 'info',
    },
    {
      name: 'Timeline neutral glyph',
      selector: '.os-timeline-glyph[data-tone="neutral"]',
      color: 'icon',
    },
    {
      name: 'Timeline ledger time',
      selector: '.os-timeline[data-time="start"] .os-timeline-time',
      width: 56,
      fontSize: 12,
      lineHeight: 20,
      coarse: { fontSize: 13 },
    },
    {
      name: 'Timeline ledger mark',
      selector: '.os-timeline[data-time="start"] .os-timeline-lead',
      width: 20,
      coarse: { width: 24 },
    },
  ],
  slots: ['.os-timeline-text'],
} satisfies ComponentGates;

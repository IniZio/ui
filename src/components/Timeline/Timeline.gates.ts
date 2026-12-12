import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Timeline default row',
      selector: '.os-timeline[data-density="default"] .os-timeline-item',
      height: 32,
      padding: { top: 6, bottom: 6 },
    },
    {
      name: 'Timeline compact row',
      selector: '.os-timeline[data-density="compact"] .os-timeline-item',
      height: 28,
      padding: { top: 4, bottom: 4 },
    },
    {
      name: 'Timeline lead',
      selector: '.os-timeline-lead',
      width: 20,
      height: 20,
    },
    {
      name: 'Timeline glyph disc',
      selector: '.os-timeline-glyph',
      width: 20,
      height: 20,
      border: 0,
    },
    {
      name: 'Timeline glyph',
      selector: '.os-timeline-glyph > svg',
      width: 14,
      height: 14,
    },
    {
      name: 'Timeline default text',
      selector: '.os-timeline[data-density="default"] .os-timeline-text',
      fontSize: 13,
      lineHeight: 20,
    },
    {
      name: 'Timeline compact text',
      selector: '.os-timeline[data-density="compact"] .os-timeline-text',
      fontSize: 13,
      lineHeight: 18,
    },
    {
      name: 'Timeline time',
      selector: '.os-timeline[data-density="default"] .os-timeline-time',
      fontSize: 12,
      lineHeight: 20,
    },
  ],
  slots: ['.os-timeline-text'],
} satisfies ComponentGates;

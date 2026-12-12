import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'StatusDot',
      selector: '.os-status-dot:not([data-tone="unread"])',
      width: 7,
      height: 7,
      border: 0,
      padding: 0,
    },
    {
      name: 'StatusDot unread',
      selector: '.os-status-dot[data-tone="unread"]',
      width: 6,
      height: 6,
      border: 0,
      padding: 0,
    },
  ],
} satisfies ComponentGates;

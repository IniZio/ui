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
    {
      name: 'StatusDot neutral',
      selector: '.os-status-dot[data-tone="neutral"]',
      color: 'muted',
    },
    {
      name: 'StatusDot ok',
      selector: '.os-status-dot[data-tone="ok"]',
      color: 'ok',
    },
    {
      name: 'StatusDot bad',
      selector: '.os-status-dot[data-tone="bad"]',
      color: 'bad',
    },
    {
      name: 'StatusDot warn',
      selector: '.os-status-dot[data-tone="warn"]',
      color: 'warn',
    },
    {
      name: 'StatusDot info',
      selector: '.os-status-dot[data-tone="info"]',
      color: 'info',
    },
    {
      name: 'StatusDot run',
      selector: '.os-status-dot[data-tone="run"]',
      color: 'info',
    },
    {
      name: 'StatusDot unread',
      selector: '.os-status-dot[data-tone="unread"]',
      color: 'text',
    },
  ],
} satisfies ComponentGates;

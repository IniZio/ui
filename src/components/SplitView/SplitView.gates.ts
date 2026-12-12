import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'SplitView side pane',
      selector: '.os-split-view-side',
      width: 260,
      padding: { top: 0, right: 16, bottom: 16, left: 16 },
      at: ['desktop'],
    },
    {
      name: 'SplitView side pane on a tablet',
      selector: '.os-split-view-side',
      width: 240,
      padding: { top: 0, right: 16, bottom: 16, left: 16 },
      at: ['tablet'],
    },
    {
      name: 'SplitView hairline between the column and the pane',
      selector: '.os-split-view',
      pseudo: '::before',
      width: 1,
      at: ['desktop', 'tablet'],
    },
    {
      name: 'SplitView main column',
      selector: '.os-split-view-main',
      padding: { top: 16, right: 24, bottom: 40, left: 24 },
      at: ['desktop'],
    },
    {
      name: 'SplitView main column on a tablet',
      selector: '.os-split-view-main',
      padding: { top: 16, right: 20, bottom: 40, left: 20 },
      at: ['tablet'],
    },
    {
      name: 'SplitView main column on a phone',
      selector: '.os-split-view-main',
      padding: { top: 12, right: 16, bottom: 16, left: 16 },
      at: ['phone'],
    },
    {
      name: 'SplitView tabs on a phone',
      selector: '.os-split-view-tabs',
      padding: { top: 12, right: 0, bottom: 4, left: 0 },
      at: ['phone'],
    },
  ],
  slots: ['.os-split-view-head', '.os-split-view-body', '.os-split-view-side'],
} satisfies ComponentGates;

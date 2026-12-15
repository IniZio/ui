import type { ComponentGates } from '../../../gates/density.ts';
import type { ByRole } from '../../../gates/overlay.ts';

const details: ByRole = { role: 'button', name: 'Details' };
const block: ByRole = { role: 'heading', name: 'Assignee and branch' };

export default {
  density: [
    {
      name: 'SplitView side pane',
      selector: '.os-split-view:not([data-fill]) .os-split-view-side',
      width: 260,
      padding: { top: 0, right: 16, bottom: 16, left: 16 },
      at: ['desktop'],
    },
    {
      name: 'SplitView side pane on a tablet',
      selector: '.os-split-view:not([data-fill]) .os-split-view-side',
      width: 240,
      padding: { top: 0, right: 16, bottom: 16, left: 16 },
      at: ['tablet'],
    },
    {
      name: 'SplitView side pane of a filled view starts a pane padding under the top',
      selector: '.os-split-view[data-fill] .os-split-view-side',
      width: 260,
      padding: { top: 16, right: 16, bottom: 16, left: 16 },
      at: ['desktop'],
    },
    {
      name: 'SplitView side pane of a filled view on a tablet',
      selector: '.os-split-view[data-fill] .os-split-view-side',
      width: 240,
      padding: { top: 16, right: 16, bottom: 16, left: 16 },
      at: ['tablet'],
    },
    {
      name: 'SplitView hairline between the column and the pane',
      selector: '.os-split-view:not([data-resizable]):not(:has(.os-stage))',
      pseudo: '::before',
      width: 1,
      at: ['desktop', 'tablet'],
    },
    {
      name: 'SplitView main column',
      selector: '.os-split-view:not([data-fill]) .os-split-view-main',
      padding: { top: 16, right: 24, bottom: 40, left: 24 },
      at: ['desktop'],
    },
    {
      name: 'SplitView main column on a tablet',
      selector: '.os-split-view:not([data-fill]) .os-split-view-main',
      padding: { top: 16, right: 20, bottom: 40, left: 20 },
      at: ['tablet'],
    },
    {
      name: 'SplitView main column on a phone',
      selector: '.os-split-view:not([data-fill]) .os-split-view-main',
      padding: { top: 12, right: 16, bottom: 16, left: 16 },
      at: ['phone'],
    },
    {
      name: 'SplitView filled main region: no column cap and no padding',
      selector: '.os-split-view[data-fill] .os-split-view-main',
      padding: 0,
    },
    {
      name: 'SplitView resize handle: an 8px grip at every pointer, its 44px tap square a pseudo-element',
      selector: '.os-split-view-handle',
      width: 8,
      coarse: { width: 8 },
      at: ['desktop', 'tablet'],
    },
    {
      name: 'SplitView resize handle line, the hairline between the column and the pane',
      selector: '.os-split-view-handle > .os-separator',
      width: 1,
      at: ['desktop', 'tablet'],
    },
    {
      name: 'SplitView button for a collapsed pane: a 44px row on a phone, gone from 640px wide',
      selector: '.os-split-view-toggle',
      height: 0,
      phone: { height: 44 },
    },
    {
      name: 'SplitView summary chips sit under the head on a phone only',
      selector: '.os-split-view-summary',
      padding: { top: 0 },
      phone: { padding: { top: 8 } },
    },
    {
      name: 'SplitView with no side: the main region alone takes the whole width, no pane, hairline or handle',
      selector: '.os-split-view:not(:has(> .os-split-view-side)) > .os-split-view-main',
      width: 1280,
      padding: 0,
      at: ['desktop'],
    },
    {
      name: 'SplitView with no side on a tablet',
      selector: '.os-split-view:not(:has(> .os-split-view-side)) > .os-split-view-main',
      width: 820,
      padding: 0,
      at: ['tablet'],
    },
    {
      name: 'SplitView with no side on a phone: no tabs either',
      selector: '.os-split-view:not(:has(> .os-split-view-side)) > .os-split-view-main',
      width: 390,
      padding: 0,
      at: ['phone'],
    },
    {
      name: 'SplitView tabs on a phone',
      selector: '.os-split-view:not([data-fill]) .os-split-view-tabs',
      padding: { top: 12, right: 0, bottom: 4, left: 0 },
      at: ['phone'],
    },
    {
      name: 'SplitView tabs of a filled view on a phone pad their own sides',
      selector: '.os-split-view[data-fill] .os-split-view-tabs',
      padding: { top: 12, right: 16, bottom: 4, left: 16 },
      at: ['phone'],
    },
  ],
  phoneKeyboard: [
    {
      name: 'the pane of a collapsed split view starts shut on a phone',
      expect: { hidden: block },
    },
    {
      name: 'Enter on its button opens the block',
      do: [{ focus: details }, { press: 'Enter' }],
      expect: { shown: block },
    },
    {
      name: 'Enter again shuts it',
      do: [{ press: 'Enter' }],
      expect: { hidden: block },
    },
  ],
  slots: [
    '.os-split-view-head',
    '.os-split-view-summary',
    '.os-split-view-body',
    '.os-split-view-side',
    '.os-split-view-block',
    '.os-stage-sheet',
  ],
} satisfies ComponentGates;

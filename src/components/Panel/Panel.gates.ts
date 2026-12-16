import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Panel well sheet',
      selector: '.os-panel[data-variant="well"]',
      border: 0,
      radius: 'sheet',
    },
    {
      name: 'Panel section has no rule',
      selector: '.os-panel[data-variant="section"]',
      border: 0,
    },
    {
      name: 'Panel head',
      selector: '.os-panel[data-variant="section"] .os-panel-head:not(:has(.os-panel-actions))',
      height: 28,
      coarse: { height: 44 },
    },
    {
      name: 'Panel head with actions',
      selector: '.os-panel[data-variant="section"] .os-panel-head:has(.os-panel-actions)',
      height: 28,
      coarse: { height: 44 },
    },
    {
      name: 'Panel title',
      selector: '.os-panel[data-variant="section"] .os-panel-title',
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 480,
      coarse: { fontSize: 15, lineHeight: 20 },
    },
    {
      name: 'Panel well title',
      selector: '.os-panel[data-variant="well"] .os-panel-title',
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 480,
      coarse: { fontSize: 15, lineHeight: 20 },
    },
    {
      name: 'Panel well head',
      selector: '.os-panel[data-variant="well"] .os-panel-head:not(:has(.os-panel-actions))',
      height: 34,
      coarse: { height: 36 },
    },
    {
      name: 'Panel well head with actions',
      selector: '.os-panel[data-variant="well"] .os-panel-head:has(.os-panel-actions)',
      height: 44,
      coarse: { height: 52 },
    },
    {
      name: 'Panel well body',
      selector: '.os-panel[data-variant="well"] .os-panel-body',
      padding: { right: 16, bottom: 16, left: 16 },
    },
    {
      name: 'Panel well foot',
      selector: '.os-panel[data-variant="well"] .os-panel-foot',
      height: 40,
      coarse: { height: 48 },
    },
    {
      name: 'Panel foot label',
      selector: '.os-panel[data-variant="section"] .os-panel-foot > span',
      fontSize: 12,
      lineHeight: 16,
      coarse: { fontSize: 13, lineHeight: 18 },
    },
    {
      name: 'Panel well foot label',
      selector: '.os-panel[data-variant="well"] .os-panel-foot > span',
      fontSize: 12,
      lineHeight: 16,
      coarse: { fontSize: 13, lineHeight: 18 },
    },
    {
      name: 'Panel terminal well',
      selector: '.os-panel[data-variant="terminal"]',
      radius: 'pane',
    },
    {
      name: 'Panel terminal head',
      selector: '.os-panel[data-variant="terminal"] .os-panel-head',
      height: 32,
      coarse: { height: 48 },
    },
    {
      name: 'Panel terminal title',
      selector: '.os-panel[data-variant="terminal"] .os-panel-title',
      fontSize: 12,
      lineHeight: 16,
      coarse: { fontSize: 13, lineHeight: 18 },
    },
    {
      name: 'Panel terminal body',
      selector: '.os-panel[data-variant="terminal"] .os-panel-body',
      padding: { top: 12, right: 14, bottom: 14, left: 14 },
      fontSize: 12,
      lineHeight: 18,
      coarse: { fontSize: 13, lineHeight: 20 },
    },
  ],
  slots: ['.os-panel-body', '.os-panel-actions', '.os-panel-foot'],
} satisfies ComponentGates;

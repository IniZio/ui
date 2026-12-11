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
      selector: '.os-panel[data-variant="section"] .os-panel-head',
      height: 32,
    },
    {
      name: 'Panel title',
      selector: '.os-panel-title',
      fontSize: 14,
      lineHeight: 20,
      fontWeight: 600,
    },
    {
      name: 'Panel well head',
      selector: '.os-panel[data-variant="well"] .os-panel-head',
      height: 48,
    },
    {
      name: 'Panel well body',
      selector: '.os-panel[data-variant="well"] .os-panel-body',
      padding: { right: 20, bottom: 20, left: 20 },
    },
    {
      name: 'Panel well foot',
      selector: '.os-panel[data-variant="well"] .os-panel-foot',
      height: 48,
    },
    { name: 'Panel foot label', selector: '.os-panel-foot > span', fontSize: 12, lineHeight: 16 },
  ],
  slots: ['.os-panel-body', '.os-panel-actions', '.os-panel-foot'],
} satisfies ComponentGates;

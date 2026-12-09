import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Panel top rule',
      selector: '.os-panel[data-variant="section"]',
      border: { top: 1, right: 0, bottom: 0, left: 0 },
    },
    {
      name: 'Panel head',
      selector: '.os-panel[data-variant="section"] .os-panel-head',
      height: 36,
    },
    {
      name: 'Panel title',
      selector: '.os-panel-title',
      fontSize: 16,
      lineHeight: 22,
      fontWeight: 600,
    },
    {
      name: 'Panel well head',
      selector: '.os-panel[data-variant="well"] .os-panel-head',
      height: 36,
    },
    {
      name: 'Panel well body',
      selector: '.os-panel[data-variant="well"] .os-panel-body',
      padding: 12,
    },
    {
      name: 'Panel well foot',
      selector: '.os-panel[data-variant="well"] .os-panel-foot',
      height: 36,
    },
    { name: 'Panel foot label', selector: '.os-panel-foot > span', fontSize: 12, lineHeight: 16 },
  ],
  slots: ['.os-panel-body', '.os-panel-actions', '.os-panel-foot'],
} satisfies ComponentGates;

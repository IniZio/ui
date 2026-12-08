import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    { name: 'Panel top rule', selector: '[data-variant="section"]', border: 1 },
    { name: 'Panel head', selector: '[data-variant="section"] .os-panel-head', height: 36 },
    {
      name: 'Panel title',
      selector: '.os-panel-title',
      fontSize: 16,
      lineHeight: 22,
      fontWeight: 600,
    },
    { name: 'Panel well head', selector: '[data-variant="well"] .os-panel-head', height: 36 },
    { name: 'Panel well body', selector: '[data-variant="well"] .os-panel-body', padding: 12 },
    { name: 'Panel well foot', selector: '[data-variant="well"] .os-panel-foot', height: 36 },
    { name: 'Panel foot label', selector: '.os-panel-foot > span', fontSize: 12, lineHeight: 16 },
  ],
  interactive: false,
} satisfies ComponentGates;

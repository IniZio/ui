import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Stage page',
      selector: '.os-stage[data-measure="page"]',
      padding: { top: 32, right: 20, bottom: 40, left: 20 },
      background: 'stage',
      phone: { padding: 0 },
    },
    {
      name: 'Stage page sheet',
      selector: '.os-stage[data-measure="page"] > .os-stage-sheet',
      padding: 40,
      radius: 'sheet',
      background: 'raised',
      phone: { padding: 16, radius: 'flat' },
    },
    {
      name: 'Stage fill',
      selector: '.os-stage[data-measure="fill"]',
      padding: 8,
      background: 'stage',
      phone: { padding: 0 },
    },
    {
      name: 'Stage fill sheet',
      selector: '.os-stage[data-measure="fill"] > .os-stage-sheet',
      padding: 0,
      radius: 'sheet',
      background: 'raised',
      phone: { radius: 'flat' },
    },
  ],
  slots: ['.os-stage', '.os-stage-sheet'],
} satisfies ComponentGates;

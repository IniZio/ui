import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    { name: 'Page narrow column', selector: '.os-page[data-width="narrow"]', width: 640 },
    { name: 'Page default column', selector: '.os-page[data-width="default"]', width: 960 },
    { name: 'Page wide column fills', selector: '.os-page[data-width="wide"]', width: 1120 },
    {
      name: 'Page body padding',
      selector: '.os-page:not([data-flush]) .os-page-body',
      padding: 16,
    },
    {
      name: 'Page flush body: no padding above, the page padding on the other sides',
      selector: '.os-page[data-flush] .os-page-body',
      padding: { top: 0, right: 16, bottom: 16, left: 16 },
    },
    {
      name: 'Page foot bar',
      selector: '.os-page-foot',
      height: 48,
      border: { top: 1, right: 0, bottom: 0, left: 0 },
      padding: { right: 16, left: 16 },
      coarse: { height: 56 },
    },
  ],
  slots: ['.os-page-body', '.os-page-foot-start', '.os-page-foot-end'],
} satisfies ComponentGates;

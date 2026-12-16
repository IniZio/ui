import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'SidebarBrand row',
      selector: '.os-sidebar-brand',
      height: 28,
      coarse: { height: 40 },
    },
    {
      name: 'SidebarBrand mark',
      selector: '.os-sidebar-brand:not(.os-sidebar[data-rail] *) .os-sidebar-brand-mark',
      width: 18,
      height: 18,
    },
    {
      name: 'SidebarBrand name',
      selector: '.os-sidebar-brand:not(.os-sidebar[data-rail] *) .os-sidebar-brand-name',
      fontSize: 14,
      lineHeight: 20,
      fontWeight: 500,
    },
  ],
  align: [
    {
      name: 'SidebarBrand mark, name and end share a centre line',
      check: 'bar',
      bar: '.os-sidebar-brand:not(.os-sidebar[data-rail] *)',
      freeGaps: 'The end slot is pushed to the far end of the row.',
    },
  ],
  slots: ['.os-sidebar-brand-mark', '.os-sidebar-brand-name', '.os-sidebar-brand-end'],
} satisfies ComponentGates;

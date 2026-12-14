import type { ComponentGates } from '../../../gates/density.ts';
import type { ByRole } from '../../../gates/overlay.ts';

const link = (name: string): ByRole => ({ role: 'link', name });

export default {
  density: [
    {
      name: 'Breadcrumb trail',
      selector: '.os-breadcrumb',
      height: 18,
      fontSize: 13,
      lineHeight: 18,
      coarse: { height: 20, fontSize: 15, lineHeight: 20 },
    },
    {
      name: 'Breadcrumb ancestor',
      selector: '.os-breadcrumb-link',
      height: 18,
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 400,
      border: 0,
      padding: 0,
      coarse: { height: 44, fontSize: 15, lineHeight: 20, padding: { top: 12, bottom: 12 } },
    },
    {
      name: 'Breadcrumb current page',
      selector: '.os-breadcrumb-current',
      height: 18,
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 480,
      border: 0,
      padding: 0,
      coarse: { height: 20, fontSize: 15, lineHeight: 20 },
    },
  ],
  align: [
    {
      name: 'Breadcrumb trail',
      check: 'bar',
      bar: '.os-breadcrumb-list',
      items: '.os-breadcrumb-item',
    },
  ],
  keyboard: [
    {
      name: 'Tab moves to the next ancestor',
      do: [{ focus: link('Acme') }, { press: 'Tab' }],
      expect: { focused: link('Reviews') },
    },
    {
      name: 'Tab moves on to the last ancestor',
      do: [{ press: 'Tab' }],
      expect: { focused: link('Open') },
    },
    {
      name: 'Tab skips the current page and leaves the trail',
      do: [{ press: 'Tab' }],
      expect: { focused: link('Platform engineering') },
    },
    {
      name: 'Shift+Tab returns to the last ancestor',
      do: [{ press: 'Shift+Tab' }],
      expect: { focused: link('Open') },
    },
    {
      name: 'the current page is not a link',
      expect: { hidden: link('Review 482') },
    },
  ],
} satisfies ComponentGates;

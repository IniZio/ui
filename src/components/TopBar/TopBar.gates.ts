import type { ComponentGates } from '../../../gates/density.ts';
import type { ByRole } from '../../../gates/overlay.ts';

const notifications: ByRole = { role: 'button', name: 'Notifications' };
const notificationsTip: ByRole = { role: 'tooltip', name: 'Notifications' };
const moreTip: ByRole = { role: 'tooltip', name: 'More' };

export default {
  density: [
    { name: 'TopBar bar', selector: '.os-top-bar-inner', height: 52 },
    {
      name: 'TopBar brand',
      selector: '.os-top-bar-brand',
      fontSize: 16,
      lineHeight: 22,
      fontWeight: 650,
    },
    {
      name: 'TopBar link',
      selector: '.os-top-bar-link[data-state="rest"]',
      height: 32,
      fontSize: 14,
      lineHeight: 20,
      fontWeight: 400,
      border: 0,
      radius: 'control',
    },
    {
      name: 'TopBar current link',
      selector: '.os-top-bar-link[aria-current="page"]',
      height: 32,
      fontSize: 14,
      lineHeight: 20,
      fontWeight: 550,
      radius: 'control',
    },
  ],
  states: ['hover', 'pressed', 'focus'],
  keyboard: [
    {
      name: 'an IconButton shows its label on keyboard focus',
      do: [{ focus: notifications }],
      expect: { shown: notificationsTip },
    },
    {
      name: 'the label follows focus to the next button',
      do: [{ press: 'Tab' }],
      expect: { shown: moreTip },
    },
    { name: 'the previous label hides', expect: { hidden: notificationsTip } },
    { name: 'Escape hides the label', do: [{ press: 'Escape' }], expect: { hidden: moreTip } },
  ],
  slots: ['.os-top-bar-brand', '.os-top-bar-end'],
} satisfies ComponentGates;

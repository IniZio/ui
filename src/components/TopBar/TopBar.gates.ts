import type { ComponentGates } from '../../../gates/density.ts';
import type { ByRole } from '../../../gates/overlay.ts';

const notifications: ByRole = { role: 'button', name: 'Notifications' };
const notificationsTip: ByRole = { role: 'tooltip', name: 'Notifications' };
const moreTip: ByRole = { role: 'tooltip', name: 'More' };

export default {
  density: [
    { name: 'TopBar bar', selector: '.os-top-bar-inner', height: 48 },
    {
      name: 'TopBar pane bar',
      selector: '.os-top-bar[data-variant="pane"]',
      height: 48,
    },
    {
      name: 'TopBar pane bar padding',
      selector: '.os-top-bar[data-variant="pane"] .os-top-bar-inner',
      padding: { left: 10, right: 16, top: 0, bottom: 0 },
    },
    {
      name: 'TopBar pane toggle',
      selector: '.os-top-bar-start .os-icon-button',
      height: 28,
      width: 28,
      coarse: { height: 36, width: 36 },
    },
    {
      name: 'TopBar brand',
      selector: '.os-top-bar-brand',
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 480,
      coarse: { fontSize: 15, lineHeight: 20 },
    },
    {
      name: 'TopBar link',
      selector: '.os-top-bar-link[data-state="rest"]',
      height: 28,
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 400,
      border: 0,
      radius: 'control',
      coarse: { height: 36, fontSize: 15, lineHeight: 20 },
    },
    {
      name: 'TopBar current link',
      selector: '.os-top-bar-link[aria-current="page"]',
      height: 28,
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 400,
      radius: 'control',
      coarse: { height: 36, fontSize: 15, lineHeight: 20 },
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
  slots: ['.os-top-bar-brand', '.os-top-bar-start', '.os-top-bar-end'],
} satisfies ComponentGates;

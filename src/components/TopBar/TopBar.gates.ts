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
      name: 'TopBar pane bar with a fixed edge',
      selector: '.os-top-bar[data-variant="pane"][data-edge="always"]',
      height: 48,
      background: 'raised',
    },
    {
      name: 'TopBar pane bar padding',
      selector: '.os-top-bar[data-variant="pane"] .os-top-bar-inner',
      padding: { left: 10, right: 16, top: 0, bottom: 0 },
      phone: { padding: { left: 8, right: 8, top: 0, bottom: 0 } },
    },
    {
      name: 'TopBar pane button with a glyph folds to the glyph on a phone',
      selector: '.os-top-bar-end > .os-button',
      at: ['phone'],
      width: 36,
      height: 36,
      padding: { left: 0, right: 0 },
    },
    {
      name: 'TopBar pane search folds to its glyph on a phone',
      selector: '.os-top-bar-end > .os-input-group',
      at: ['phone'],
      width: 36,
      height: 36,
    },
    {
      name: 'TopBar pane breadcrumb keeps the current page in the heading size on a phone',
      selector: '.os-top-bar[data-variant="pane"] .os-breadcrumb-current',
      at: ['phone'],
      fontSize: 16,
      lineHeight: 24,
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
      name: 'TopBar end note is whole beside the end buttons on a wide window',
      selector: '.os-top-bar-note',
      at: ['desktop'],
      clipped: false,
      fontSize: 12,
      lineHeight: 16,
      color: 'muted',
      coarse: { fontSize: 13, lineHeight: 18 },
    },
    {
      name: 'TopBar end note is cut with an ellipsis before the breadcrumb on a tablet',
      selector: '.os-top-bar-note',
      at: ['tablet'],
      clipped: true,
    },
    {
      name: 'TopBar end note is gone before the breadcrumb on a phone',
      selector: '.os-top-bar-note',
      at: ['phone'],
      width: 0,
    },
    {
      name: 'TopBar breadcrumb stays whole beside the end note',
      selector: '.os-top-bar:has(.os-top-bar-note) .os-breadcrumb-current',
      at: ['desktop', 'tablet'],
      clipped: false,
    },
    {
      name: 'TopBar end buttons keep their size beside the end note',
      selector: '.os-top-bar-note ~ .os-icon-button',
      width: 28,
      height: 28,
      coarse: { width: 36, height: 36 },
    },
    {
      name: 'TopBar bar with an end note does not overflow',
      selector: '.os-top-bar:has(.os-top-bar-note) .os-top-bar-inner',
      clipped: false,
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
  align: [
    { name: 'TopBar start', check: 'bar', bar: '.os-top-bar-start' },
    { name: 'TopBar end', check: 'bar', bar: '.os-top-bar-end' },
    { name: 'TopBar nav', check: 'bar', bar: '.os-top-bar-nav' },
    {
      name: 'TopBar edge pane start',
      check: 'bar',
      bar: '.os-top-bar[data-edge="always"] .os-top-bar-start',
    },
    {
      name: 'TopBar bar',
      check: 'bar',
      bar: '.os-top-bar-inner',
      freeGaps: 'the start and the end of the bar sit at its two ends',
    },
    {
      name: 'TopBar icon button glyph centred',
      check: 'centred',
      control: '.os-top-bar .os-icon-button',
    },
    {
      name: 'TopBar search glyph centred',
      check: 'centred',
      control: '.os-top-bar .os-input-group-start',
    },
    {
      name: 'TopBar button glyph on its label',
      check: 'on-text',
      row: '.os-top-bar .os-button:has(> svg.os-icon)',
      mark: ':scope > svg.os-icon',
      at: ['desktop', 'tablet'],
    },
    {
      name: 'TopBar collapsed button glyph centred',
      check: 'centred',
      control: '.os-top-bar .os-button:has(> svg.os-icon)',
      at: ['phone'],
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

import type { ComponentGates } from '../../../gates/density.ts';
import type { ByRole } from '../../../gates/overlay.ts';

const toggle: ByRole = { role: 'button', name: 'Toggle sidebar' };
const closedToggle: ByRole = { ...toggle, expanded: false };
const drawer: ByRole = { role: 'navigation', name: 'Sections' };
const runs: ByRole = { role: 'link', name: 'Runs' };
const dashboard: ByRole = { role: 'link', name: 'Dashboard' };
const settings: ByRole = { role: 'link', name: 'Settings' };

export default {
  density: [
    {
      name: 'AppShell top bar region',
      selector: '.os-app-shell-top',
      height: 48,
      border: 0,
    },
    {
      name: 'AppShell sidebar region',
      selector: '.os-app-shell-side',
      at: ['desktop'],
      width: 220,
      border: 0,
    },
    {
      name: 'AppShell sidebar region is the rail on a tablet',
      selector: '.os-app-shell-side',
      at: ['tablet'],
      width: 56,
      border: 0,
    },
    {
      name: 'AppShell rail link on a tablet: the glyph alone in a 40 square',
      selector:
        '.os-app-shell-side .os-sidebar-group:not(:has(> .os-sidebar-label, > .os-sidebar-toggle)) .os-sidebar-link',
      at: ['tablet'],
      width: 40,
      height: 40,
    },
    {
      name: 'AppShell drawer on a phone: 300 wide, the window high, off the canvas until opened',
      selector: '.os-app-shell:not([data-phone-nav]) .os-app-shell-side',
      at: ['phone'],
      width: 300,
      height: 844,
      bottom: 0,
      padding: { top: 0, bottom: 0 },
      border: 0,
    },
    {
      name: 'AppShell main region',
      selector: '.os-app-shell-main',
      border: 0,
      padding: 0,
    },
    {
      name: 'AppShell pane keeps its corner on a tablet',
      selector: '.os-app-shell-main',
      at: ['desktop', 'tablet'],
      radius: 'pane',
    },
    {
      name: 'AppShell pane is full bleed on a phone',
      selector: '.os-app-shell-main',
      at: ['phone'],
      width: 390,
      bottom: 0,
      radius: 'flat',
    },
    {
      name: 'AppShell pane header on a phone',
      selector: '.os-app-shell-main .os-top-bar[data-variant="pane"] .os-top-bar-inner',
      at: ['phone'],
      height: 48,
      padding: { left: 8, right: 8, top: 0, bottom: 0 },
    },
  ],
  phoneKeyboard: [
    { name: 'the drawer starts closed', expect: { hidden: drawer } },
    {
      name: 'the toggle opens the drawer on Enter',
      do: [{ focus: toggle }, { press: 'Enter' }],
      expect: { shown: drawer },
    },
    { name: 'focus moves to the current link', expect: { focused: runs } },
    {
      name: 'Tab wraps',
      do: [{ focus: settings }, { press: 'Tab' }],
      expect: { focused: runs },
    },
    {
      name: 'Shift+Tab wraps',
      do: [{ focus: runs }, { press: 'Shift+Tab' }],
      expect: { focused: settings },
    },
    { name: 'Escape closes', do: [{ press: 'Escape' }], expect: { hidden: drawer } },
    { name: 'focus returns to the toggle', expect: { focused: toggle } },
    { name: 'the toggle states it is closed', expect: { shown: closedToggle } },
    { name: 'opens again on Enter', do: [{ press: 'Enter' }], expect: { shown: drawer } },
    { name: 'a scrim tap closes', do: [{ tap: 'scrim' }], expect: { hidden: drawer } },
    { name: 'focus returns after the scrim tap', expect: { focused: toggle } },
    {
      name: 'opens from the toggle',
      do: [{ focus: toggle }, { press: 'Enter' }],
      expect: { shown: drawer },
    },
    {
      name: 'a destination closes',
      do: [{ focus: dashboard }, { press: 'Enter' }],
      expect: { hidden: drawer },
    },
    { name: 'focus returns after a destination', expect: { focused: toggle } },
  ],
  slots: ['.os-app-shell-top', '.os-app-shell-side', '.os-app-shell-main'],
} satisfies ComponentGates;

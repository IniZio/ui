import type { ComponentGates } from '../../../gates/density.ts';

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
      width: 220,
      border: 0,
    },
    {
      name: 'AppShell main region',
      selector: '.os-app-shell-main',
      border: 0,
      padding: 0,
    },
  ],
  slots: ['.os-app-shell-top', '.os-app-shell-side', '.os-app-shell-main'],
} satisfies ComponentGates;

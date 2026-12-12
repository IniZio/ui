import type { Check, Gate, Rendering } from './checks.ts';
import type { ViewportName } from './env.ts';

/**
 * A check known to fail until a later slice of work lands. The check still runs. While it finds
 * something wrong the run stays green and the report notes it; once it passes, the run fails until
 * the entry is removed. So every entry is removed by the change that fixes it.
 */
export type Pending = {
  gate: Gate;
  component: string;
  viewports: readonly ViewportName[];
  /** Leave out for every rendering. */
  renderings?: readonly Rendering[];
  reason: string;
};

const COARSE = ['tablet', 'phone'] as const;

export const PENDING: readonly Pending[] = [
  {
    gate: 'G6 density',
    component: 'Sidebar',
    viewports: ['phone'],
    renderings: ['html'],
    reason:
      'at phone width the fixture squeezes the sidebar and the rail; the drawer is a later slice',
  },
  {
    gate: 'G1 parity',
    component: 'Dialog',
    viewports: ['phone'],
    reason:
      'the open dialog differs in 1.0 to 1.2% of its pixels between the renderings at phone width; the bottom sheet that replaces the centred dialog is a later slice',
  },
  {
    gate: 'G1 parity',
    component: 'Tooltip',
    viewports: ['phone'],
    reason:
      'the open tooltips differ in 0.2% of their pixels at phone width, placed against the screen edge; touch hides tooltips in a later slice',
  },
  {
    gate: 'G1 parity',
    component: 'ProgressRing',
    viewports: COARSE,
    reason:
      'the 15px column labels measure 1/64px wider in the story than in the fixture with equal computed styles and fonts, so 0.45% of pixels differ; the cause is not found',
  },
];

export const pendingFor = (check: Check): Pending | undefined =>
  PENDING.find(
    (p) =>
      p.gate === check.gate &&
      p.component === check.component &&
      p.viewports.includes(check.viewport) &&
      (p.renderings ?? [check.rendering]).includes(check.rendering),
  );

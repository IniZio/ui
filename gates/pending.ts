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

const ALL = ['desktop', 'tablet', 'phone'] as const;

export const PENDING: readonly Pending[] = [
  {
    gate: 'G10 align',
    component: 'Button',
    viewports: ['phone'],
    reason: 'a collapsed button (data-collapse) sits its glyph 3px left of the centre on a phone',
  },
  {
    gate: 'G10 align',
    component: 'TopBar',
    viewports: ALL,
    reason:
      'the start and the nav set 2px gaps, off the 4px scale; on a phone the collapsed Rerun button sits its glyph 3px left of the centre',
  },
  {
    gate: 'G10 align',
    component: 'Tabs',
    viewports: ALL,
    reason: 'tabs in a list sit 2px apart, off the 4px scale',
  },
  {
    gate: 'G10 align',
    component: 'Composer',
    viewports: ALL,
    reason: 'the badge and the button in the start tools sit 2px apart, off the 4px scale',
  },
  {
    gate: 'G10 align',
    component: 'List',
    viewports: ALL,
    reason:
      'a stacked row centres its avatar on the title and summary together, 3 to 15px below the title line; the unread dot sits 10.5 to 16.5px below it',
  },
  {
    gate: 'G10 align',
    component: 'Menu',
    viewports: ALL,
    reason:
      'the check of an item with a description centres on both lines, 8 to 9.5px below the label line',
  },
  {
    gate: 'G10 align',
    component: 'Table',
    viewports: ALL,
    reason:
      'the Title column of the compact table collapses to 41px, so the title draws nothing and the tags start 8px right of the head; on a phone the status sits 1.5px above the title line and an avatar 2.5px below',
  },
  {
    gate: 'G10 align',
    component: 'Toast',
    viewports: ['tablet', 'phone'],
    reason:
      'a toast whose text wraps centres its glyph, action and close on both lines, 10.5px below the first line',
  },
  {
    gate: 'G10 align',
    component: 'SaveBar',
    viewports: ['phone'],
    reason: 'a wrapped message centres its glyph on both lines, 10.5px below the first line',
  },
  {
    gate: 'G10 align',
    component: 'Sidebar',
    viewports: ['tablet', 'phone'],
    reason:
      'a pinned link whose text wraps centres its status dot on both lines, 10.5px below the first',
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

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

/** Targets under 44 by 44 on a coarse pointer, measured 2026-12-12. Touch hit areas are the next slice. */
const SMALL_TARGETS = [
  'AppShell',
  'Banner',
  'Breadcrumb',
  'Button',
  'Checkbox',
  'Composer',
  'Dialog',
  'EmptyState',
  'ErrorState',
  'Field',
  'FilterBar',
  'FilterChip',
  'GroupHeader',
  'IconButton',
  'Input',
  'InputGroup',
  'Menu',
  'Page',
  'PageHead',
  'Pager',
  'Panel',
  'Popover',
  'PropertyList',
  'SaveBar',
  'Section',
  'Select',
  'SettingRow',
  'Sheet',
  'Sidebar',
  'Switch',
  'Tabs',
  'Tag',
  'Toast',
  'Tooltip',
  'TopBar',
  'WorkspaceSwitcher',
] as const;

/** Folders another open branch holds, so their rows do not state coarse sizes yet. */
const COARSE_ROWS_HELD = [
  'FilterBar',
  'FilterChip',
  'GroupHeader',
  'Popover',
  'Priority',
  'PropertyList',
  'Section',
  'SettingRow',
  'Tag',
  'Timeline',
] as const;

export const PENDING: readonly Pending[] = [
  ...SMALL_TARGETS.map((component) => ({
    gate: 'G9 hit-area' as const,
    component,
    viewports: COARSE,
    reason: 'touch hit areas are the next slice',
  })),
  ...COARSE_ROWS_HELD.map((component) => ({
    gate: 'G6 density' as const,
    component,
    viewports: COARSE,
    reason: 'its rows state no coarse sizes while another branch holds the folder',
  })),
  {
    gate: 'G6 density',
    component: 'Tabs',
    viewports: COARSE,
    reason: 'a segment is 40 in a 44 track under touch; the tabs read the 36 control height',
  },
  {
    gate: 'G6 density',
    component: 'Input',
    viewports: COARSE,
    reason: 'a small input is 44 under touch, since a hit area cannot grow an input; it reads 36',
  },
  {
    gate: 'G6 density',
    component: 'InputGroup',
    viewports: COARSE,
    reason: 'a small input group is 44 under touch, as Input; it reads 36',
  },
  {
    gate: 'G6 density',
    component: 'Select',
    viewports: COARSE,
    reason: 'a select is 44 under touch, as a field; it reads the 36 control height',
  },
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
      'the open dialog sits 2px apart in the two renderings at phone width; bottom sheets are a later slice',
  },
  {
    gate: 'G1 parity',
    component: 'Tooltip',
    viewports: ['phone'],
    reason:
      'near the phone screen edge the two renderings place the tooltip a subpixel apart; touch hides tooltips in a later slice',
  },
  {
    gate: 'G1 parity',
    component: 'Toast',
    viewports: COARSE,
    reason: 'the story and fixture space their two trigger buttons 4px apart at touch text sizes',
  },
  {
    gate: 'G1 parity',
    component: 'ProgressRing',
    viewports: COARSE,
    reason:
      'the specimen column labels sit a pixel apart at touch text sizes; another branch holds the folder',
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

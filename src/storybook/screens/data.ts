import type { StatusTone } from '../../components/Status';

export type Run = {
  id: number;
  name: string;
  branch: string;
  status: StatusTone;
  statusText: string;
  coverage: number | null;
  duration: string;
  started: string;
};

export const RUNS: Run[] = [
  {
    id: 1496,
    name: 'Checkout flow regression',
    branch: 'main',
    status: 'run',
    statusText: 'Running',
    coverage: null,
    duration: '2m 14s',
    started: 'Just now',
  },
  {
    id: 1495,
    name: 'Refund webhooks',
    branch: 'fix/refund-retry',
    status: 'bad',
    statusText: 'Failed',
    coverage: 71.4,
    duration: '4m 02s',
    started: '12 min ago',
  },
  {
    id: 1494,
    name: 'Ledger service contract tests',
    branch: 'main',
    status: 'ok',
    statusText: 'Passed',
    coverage: 92.8,
    duration: '6m 41s',
    started: '25 min ago',
  },
  {
    id: 1493,
    name: 'Web checkout visual diff',
    branch: 'copy/checkout-strings',
    status: 'ok',
    statusText: 'Passed',
    coverage: 88.1,
    duration: '3m 09s',
    started: '48 min ago',
  },
  {
    id: 1492,
    name: 'Payments API nightly',
    branch: 'main',
    status: 'ok',
    statusText: 'Passed',
    coverage: 90.3,
    duration: '11m 52s',
    started: '2 h ago',
  },
  {
    id: 1491,
    name: 'Mobile smoke, iOS 19',
    branch: 'release/4.2',
    status: 'bad',
    statusText: 'Failed',
    coverage: 64,
    duration: '8m 27s',
    started: '2 h ago',
  },
  {
    id: 1490,
    name: 'Fraud rules backtest',
    branch: 'exp/velocity-rules',
    status: 'neutral',
    statusText: 'Canceled',
    coverage: null,
    duration: '1m 03s',
    started: '3 h ago',
  },
  {
    id: 1489,
    name: 'Invoice PDF rendering',
    branch: 'main',
    status: 'ok',
    statusText: 'Passed',
    coverage: 84.6,
    duration: '2m 55s',
    started: '4 h ago',
  },
  {
    id: 1488,
    name: 'Auth session rotation',
    branch: 'fix/session-ttl',
    status: 'ok',
    statusText: 'Passed',
    coverage: 93.5,
    duration: '5m 18s',
    started: '6 h ago',
  },
  {
    id: 1487,
    name: 'Payouts reconciliation',
    branch: 'main',
    status: 'neutral',
    statusText: 'Queued',
    coverage: null,
    duration: '—',
    started: '7 h ago',
  },
  {
    id: 1486,
    name: 'Search indexing load test',
    branch: 'perf/index-batch',
    status: 'ok',
    statusText: 'Passed',
    coverage: 77.2,
    duration: '14m 06s',
    started: '9 h ago',
  },
  {
    id: 1485,
    name: 'Webhook signature checks',
    branch: 'main',
    status: 'ok',
    statusText: 'Passed',
    coverage: 96.1,
    duration: '1m 47s',
    started: '12 h ago',
  },
  {
    id: 1484,
    name: 'Currency rounding property tests',
    branch: 'fix/round-half-even',
    status: 'bad',
    statusText: 'Failed',
    coverage: 81.9,
    duration: '3m 33s',
    started: '15 h ago',
  },
  {
    id: 1483,
    name: 'Docs link checker',
    branch: 'main',
    status: 'ok',
    statusText: 'Passed',
    coverage: 99,
    duration: '0m 58s',
    started: '22 h ago',
  },
];

export const NAV = [
  {
    links: [
      { label: 'Runs', href: '#runs' },
      { label: 'Dashboard', href: '#dashboard' },
      { label: 'Projects', href: '#projects' },
      { label: 'Recipes', href: '#recipes' },
    ],
  },
  {
    label: 'Workspace',
    links: [
      { label: 'Members', href: '#members' },
      { label: 'Billing', href: '#billing' },
      { label: 'Settings', href: '#settings' },
    ],
  },
];

export type Comment = { who: string; on: string; when: string; text: string };

export const OPEN_COMMENTS: Comment[] = [
  {
    who: 'Priya Nair',
    on: 'screenshot 2',
    when: '2 h ago',
    text: 'Counter says 1, but tiles 2 and 3 both look saved after hover.',
  },
  {
    who: 'Jordan Alvarez',
    on: 'screenshot 3',
    when: '1 h ago',
    text: 'Client wants this on the cart page too.',
  },
];

export const RESOLVED_COMMENTS: Comment[] = [
  {
    who: 'Mei Tanaka',
    on: 'the summary',
    when: '3 d ago',
    text: 'Drop the sentence about the mobile app. It does not belong in this change.',
  },
  {
    who: 'Sam Okafor',
    on: 'screenshot 1',
    when: '3 d ago',
    text: 'The guest view should show the empty state, not a zero.',
  },
  {
    who: 'Priya Nair',
    on: 'checks',
    when: '4 d ago',
    text: 'Add the 390px phone to the checks. Half of our guests are on one.',
  },
  {
    who: 'Mei Tanaka',
    on: 'screenshot 3',
    when: '4 d ago',
    text: 'Merged list is in the right order now, thanks.',
  },
];

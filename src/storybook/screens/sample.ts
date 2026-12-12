import type { TagHue } from '../../components/Tag';
import type { PriorityLevel } from '../../components/Priority';

/** One set of sample content for the product screens, so a screen reads as a real product and two screens agree. */

export type PersonKey = 'sk' | 'iv' | 'da' | 'pn' | 'lo' | 'mt' | 'ag';

export const PEOPLE: Record<PersonKey, { name: string; initials: string; hue: TagHue }> = {
  sk: { name: 'Sam Kade', initials: 'SK', hue: 'blue' },
  iv: { name: 'Ines Varga', initials: 'IV', hue: 'red' },
  da: { name: 'Dov Almeida', initials: 'DA', hue: 'green' },
  pn: { name: 'Priya Nandakumar', initials: 'PN', hue: 'purple' },
  lo: { name: 'Lena Okafor', initials: 'LO', hue: 'amber' },
  mt: { name: 'Mateo Tran', initials: 'MT', hue: 'teal' },
  ag: { name: 'Review agent', initials: 'AG', hue: 'blue' },
};

export const ME: PersonKey = 'sk';

export type RunStatus = 'passed' | 'failed' | 'running' | 'queued' | 'canceled' | 'waiting';

export const STATUS_TEXT: Record<RunStatus, string> = {
  passed: 'Passed',
  failed: 'Failed',
  running: 'Running',
  queued: 'Queued',
  canceled: 'Canceled',
  waiting: 'Waiting',
};

export const PRIORITIES = [
  'none',
  'low',
  'medium',
  'high',
] as const satisfies readonly PriorityLevel[];

export type RunLabel = 'flaky' | 'regression' | 'perf' | 'infra' | 'security' | 'docs' | 'mobile';

export const LABEL_HUE: Record<RunLabel, TagHue> = {
  flaky: 'amber',
  regression: 'red',
  perf: 'blue',
  infra: 'green',
  security: 'purple',
  docs: 'neutral',
  mobile: 'teal',
};

export type SampleRun = {
  id: number;
  name: string;
  status: RunStatus;
  /** Index into PRIORITIES. */
  priority: 0 | 1 | 2 | 3;
  labels: RunLabel[];
  branch: string;
  /** Percent, or null while a run has none. */
  coverage: number | null;
  /** Run time in seconds, or null before it starts. */
  seconds: number | null;
  who: PersonKey;
  /** Minutes since the last update. */
  minutes: number;
};

/** 36 runs, newest update first within a status. 30 pass the default filters of the Runs screen. */
export const SAMPLE_RUNS: SampleRun[] = [
  {
    id: 1508,
    name: 'Checkout flow regression',
    status: 'running',
    priority: 3,
    labels: ['regression'],
    branch: 'main',
    coverage: null,
    seconds: 134,
    who: 'sk',
    minutes: 0,
  },
  {
    id: 1507,
    name: 'Subscription renewal grace period, annual plan',
    status: 'running',
    priority: 2,
    labels: ['flaky'],
    branch: 'fix/renewal-grace',
    coverage: null,
    seconds: 341,
    who: 'iv',
    minutes: 3,
  },
  {
    id: 1506,
    name: 'Payouts reconciliation',
    status: 'queued',
    priority: 1,
    labels: [],
    branch: 'main',
    coverage: null,
    seconds: null,
    who: 'da',
    minutes: 6,
  },
  {
    id: 1505,
    name: 'Refund webhooks retry path',
    status: 'failed',
    priority: 3,
    labels: ['regression', 'flaky'],
    branch: 'fix/refund-retry',
    coverage: 71.4,
    seconds: 242,
    who: 'sk',
    minutes: 12,
  },
  {
    id: 1503,
    name: 'Mobile smoke, iOS 19',
    status: 'failed',
    priority: 2,
    labels: ['mobile'],
    branch: 'release/4.2',
    coverage: 64,
    seconds: 507,
    who: 'mt',
    minutes: 31,
  },
  {
    id: 1500,
    name: 'Currency rounding property tests',
    status: 'failed',
    priority: 2,
    labels: ['flaky'],
    branch: 'fix/round-half-even',
    coverage: 81.9,
    seconds: 213,
    who: 'pn',
    minutes: 54,
  },
  {
    id: 1499,
    name: 'Fraud rules backtest',
    status: 'canceled',
    priority: 1,
    labels: ['perf'],
    branch: 'exp/velocity-rules',
    coverage: null,
    seconds: 63,
    who: 'lo',
    minutes: 80,
  },
  {
    id: 1497,
    name: 'Card network sandbox smoke',
    status: 'failed',
    priority: 3,
    labels: ['infra'],
    branch: 'main',
    coverage: 58.3,
    seconds: 370,
    who: 'sk',
    minutes: 120,
  },
  {
    id: 1494,
    name: 'Ledger migration dry run, v7',
    status: 'failed',
    priority: 2,
    labels: ['regression'],
    branch: 'feat/ledger-v7',
    coverage: 77.6,
    seconds: 588,
    who: 'da',
    minutes: 190,
  },
  {
    id: 1504,
    name: 'Ledger service contract tests',
    status: 'passed',
    priority: 2,
    labels: [],
    branch: 'main',
    coverage: 92.8,
    seconds: 401,
    who: 'da',
    minutes: 22,
  },
  {
    id: 1502,
    name: 'Web checkout visual diff',
    status: 'passed',
    priority: 1,
    labels: ['docs'],
    branch: 'copy/checkout-strings',
    coverage: 88.1,
    seconds: 189,
    who: 'lo',
    minutes: 40,
  },
  {
    id: 1501,
    name: 'Payments API nightly',
    status: 'passed',
    priority: 3,
    labels: [],
    branch: 'main',
    coverage: 90.3,
    seconds: 712,
    who: 'ag',
    minutes: 65,
  },
  {
    id: 1498,
    name: 'Invoice PDF rendering',
    status: 'passed',
    priority: 1,
    labels: [],
    branch: 'main',
    coverage: 84.6,
    seconds: 175,
    who: 'pn',
    minutes: 100,
  },
  {
    id: 1496,
    name: 'Auth session rotation',
    status: 'passed',
    priority: 2,
    labels: ['security'],
    branch: 'fix/session-ttl',
    coverage: 93.5,
    seconds: 318,
    who: 'sk',
    minutes: 140,
  },
  {
    id: 1495,
    name: 'Search index load test',
    status: 'passed',
    priority: 0,
    labels: ['perf'],
    branch: 'perf/index-batch',
    coverage: 77.2,
    seconds: 846,
    who: 'iv',
    minutes: 175,
  },
  {
    id: 1493,
    name: 'Webhook signature checks',
    status: 'passed',
    priority: 3,
    labels: ['security'],
    branch: 'main',
    coverage: 96.1,
    seconds: 107,
    who: 'mt',
    minutes: 230,
  },
  {
    id: 1492,
    name: 'Tax calculator snapshots',
    status: 'passed',
    priority: 1,
    labels: [],
    branch: 'main',
    coverage: 89.4,
    seconds: 141,
    who: 'lo',
    minutes: 300,
  },
  {
    id: 1491,
    name: 'Receipt email templates',
    status: 'passed',
    priority: 0,
    labels: ['docs'],
    branch: 'copy/receipts',
    coverage: 85,
    seconds: 93,
    who: 'pn',
    minutes: 380,
  },
  {
    id: 1490,
    name: 'Rate limiter soak, 20 min',
    status: 'passed',
    priority: 1,
    labels: ['perf', 'infra'],
    branch: 'perf/limiter',
    coverage: 79.8,
    seconds: 1214,
    who: 'da',
    minutes: 520,
  },
  {
    id: 1489,
    name: 'Admin audit log filters',
    status: 'passed',
    priority: 2,
    labels: [],
    branch: 'main',
    coverage: 91.7,
    seconds: 238,
    who: 'iv',
    minutes: 700,
  },
  {
    id: 1488,
    name: 'SDK type compatibility',
    status: 'passed',
    priority: 1,
    labels: [],
    branch: 'release/4.2',
    coverage: 94.2,
    seconds: 127,
    who: 'ag',
    minutes: 900,
  },
  {
    id: 1487,
    name: 'Dispute evidence export',
    status: 'passed',
    priority: 2,
    labels: [],
    branch: 'main',
    coverage: 87.3,
    seconds: 276,
    who: 'sk',
    minutes: 1300,
  },
  {
    id: 1486,
    name: 'Locale fallback checks',
    status: 'passed',
    priority: 0,
    labels: ['docs'],
    branch: 'main',
    coverage: 98.4,
    seconds: 52,
    who: 'mt',
    minutes: 1500,
  },
  {
    id: 1485,
    name: 'Checkout accessibility scan',
    status: 'passed',
    priority: 1,
    labels: [],
    branch: 'fix/focus-order',
    coverage: 86.9,
    seconds: 160,
    who: 'lo',
    minutes: 1700,
  },
  {
    id: 1484,
    name: 'Docs link checker',
    status: 'passed',
    priority: 0,
    labels: ['docs'],
    branch: 'main',
    coverage: 99,
    seconds: 58,
    who: 'pn',
    minutes: 2200,
  },
  {
    id: 1483,
    name: 'Subscription proration math',
    status: 'passed',
    priority: 2,
    labels: [],
    branch: 'main',
    coverage: 90.1,
    seconds: 262,
    who: 'sk',
    minutes: 3100,
  },
  {
    id: 1482,
    name: 'Customer portal smoke',
    status: 'passed',
    priority: 1,
    labels: [],
    branch: 'main',
    coverage: 88.6,
    seconds: 301,
    who: 'sk',
    minutes: 4200,
  },
  {
    id: 1481,
    name: 'Webhook delivery latency',
    status: 'passed',
    priority: 1,
    labels: ['perf'],
    branch: 'perf/webhook-queue',
    coverage: 82.4,
    seconds: 524,
    who: 'mt',
    minutes: 5600,
  },
  {
    id: 1480,
    name: 'Coupon stacking rules',
    status: 'passed',
    priority: 2,
    labels: [],
    branch: 'main',
    coverage: 91,
    seconds: 198,
    who: 'sk',
    minutes: 7400,
  },
  {
    id: 1479,
    name: 'Invoice numbering gaps',
    status: 'passed',
    priority: 1,
    labels: ['docs'],
    branch: 'main',
    coverage: 95.2,
    seconds: 84,
    who: 'iv',
    minutes: 9200,
  },
  {
    id: 1478,
    name: 'Legacy SDK compatibility, 4.1',
    status: 'passed',
    priority: 0,
    labels: [],
    branch: 'release/4.1',
    coverage: 89.9,
    seconds: 233,
    who: 'ag',
    minutes: 9600,
  },
  {
    id: 1477,
    name: 'Hotfix backport smoke, 4.1',
    status: 'failed',
    priority: 2,
    labels: ['regression'],
    branch: 'release/4.1',
    coverage: 72.5,
    seconds: 417,
    who: 'da',
    minutes: 9900,
  },
  {
    id: 1476,
    name: 'Quarterly load test',
    status: 'passed',
    priority: 1,
    labels: ['perf'],
    branch: 'main',
    coverage: 80.2,
    seconds: 2410,
    who: 'iv',
    minutes: 12000,
  },
  {
    id: 1475,
    name: 'Data retention job',
    status: 'passed',
    priority: 1,
    labels: [],
    branch: 'main',
    coverage: 93,
    seconds: 305,
    who: 'pn',
    minutes: 14500,
  },
  {
    id: 1474,
    name: 'Billing export regression',
    status: 'failed',
    priority: 2,
    labels: ['regression'],
    branch: 'fix/export-totals',
    coverage: 68.8,
    seconds: 366,
    who: 'lo',
    minutes: 19000,
  },
  {
    id: 1473,
    name: 'Nightly dependency audit',
    status: 'passed',
    priority: 0,
    labels: ['security'],
    branch: 'main',
    coverage: 97.7,
    seconds: 77,
    who: 'ag',
    minutes: 26000,
  },
];

export type InboxKind = 'mention' | 'fail' | 'review' | 'ask' | 'comment' | 'done';

export type InboxItem = {
  kind: InboxKind;
  who: PersonKey;
  title: string;
  /** The preview line under the title. */
  reason: string;
  status: RunStatus;
  /** Minutes since it arrived. */
  minutes: number;
  unread: boolean;
};

export const INBOX: InboxItem[] = [
  {
    kind: 'mention',
    who: 'iv',
    title: 'Review the ledger migration plan',
    reason: 'Ines Varga mentioned you: can you confirm the rollback step?',
    status: 'waiting',
    minutes: 4,
    unread: true,
  },
  {
    kind: 'fail',
    who: 'ag',
    title: 'Refund webhooks failed on retry',
    reason: '2 of 38 tests fail after the timeout change; reverting one line is proposed',
    status: 'failed',
    minutes: 12,
    unread: true,
  },
  {
    kind: 'review',
    who: 'lo',
    title: 'Review the checkout copy changes',
    reason: 'Nine strings changed in web-checkout, with before and after screenshots',
    status: 'waiting',
    minutes: 60,
    unread: true,
  },
  {
    kind: 'ask',
    who: 'ag',
    title: 'Approve a schema change in ledger-service',
    reason: 'Adds a nullable currency column; it wants a yes before migrating staging',
    status: 'waiting',
    minutes: 120,
    unread: false,
  },
  {
    kind: 'comment',
    who: 'da',
    title: 'Contract tests, ledger-service',
    reason: 'Dov Almeida replied: the fixture was regenerated, rerun when ready',
    status: 'running',
    minutes: 125,
    unread: false,
  },
  {
    kind: 'fail',
    who: 'ag',
    title: 'Mobile smoke, iOS 19 failed on 3 devices',
    reason: 'Keyboard overlap on the card form; the same screens failed on 4.1',
    status: 'failed',
    minutes: 180,
    unread: false,
  },
  {
    kind: 'done',
    who: 'ag',
    title: 'Upgrade Playwright to 1.58',
    reason: 'All 412 tests pass; one flaky test is quarantined with a note',
    status: 'passed',
    minutes: 300,
    unread: false,
  },
  {
    kind: 'mention',
    who: 'pn',
    title: 'Docs link checker is green again',
    reason: 'Priya Nandakumar mentioned you in the release checklist',
    status: 'passed',
    minutes: 360,
    unread: false,
  },
  {
    kind: 'done',
    who: 'ag',
    title: 'Explain the coverage drop in payments-api',
    reason: 'Generated clients are now counted; it suggests an ignore rule',
    status: 'passed',
    minutes: 1500,
    unread: false,
  },
  {
    kind: 'done',
    who: 'ag',
    title: 'Draft release notes for 4.2',
    reason: 'Eleven changes grouped by area, ready to paste',
    status: 'passed',
    minutes: 1560,
    unread: false,
  },
  {
    kind: 'done',
    who: 'ag',
    title: 'Find slow tests in web-checkout',
    reason: 'Five tests take 61% of the time; all wait on a fixed sleep',
    status: 'passed',
    minutes: 1620,
    unread: false,
  },
  {
    kind: 'comment',
    who: 'mt',
    title: 'Rate limiter soak, 20 min',
    reason: 'Mateo Tran: queued behind two runs, expect about 10 minutes',
    status: 'queued',
    minutes: 2880,
    unread: false,
  },
];

/** "Just now", "12m ago", "3h ago", "2d ago". */
export function ago(minutes: number): string {
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (minutes < 1440) return `${Math.round(minutes / 60)}h ago`;
  return `${Math.round(minutes / 1440)}d ago`;
}

/** "52s", "4m 02s", "1h 02m", or a dash before a run starts. */
export function duration(seconds: number | null): string {
  if (seconds === null) return '—';
  if (seconds < 60) return `${seconds}s`;
  if (seconds < 3600)
    return `${Math.floor(seconds / 60)}m ${String(seconds % 60).padStart(2, '0')}s`;
  return `${Math.floor(seconds / 3600)}h ${String(Math.floor((seconds % 3600) / 60)).padStart(2, '0')}m`;
}

export type StepChip = { glyph?: 'clock' | 'gauge' | 'refresh'; text: string };

export const STEPS: { name: string; chips: StepChip[]; who: PersonKey }[] = [
  {
    name: 'Install dependencies and build',
    chips: [{ glyph: 'clock', text: '48s' }, { text: 'cache hit' }],
    who: 'ag',
  },
  {
    name: 'Unit tests, 412 files',
    chips: [
      { glyph: 'clock', text: '2m 04s' },
      { glyph: 'gauge', text: '91.2%' },
    ],
    who: 'ag',
  },
  {
    name: 'Contract tests, ledger-service',
    chips: [
      { glyph: 'refresh', text: '2 retries' },
      { glyph: 'clock', text: '1m 12s' },
    ],
    who: 'da',
  },
  {
    name: 'Browser tests, checkout flow',
    chips: [{ glyph: 'clock', text: '1m 38s' }, { text: 'shard 3 of 4' }],
    who: 'ag',
  },
  { name: 'Visual diff, 14 pages', chips: [{ glyph: 'clock', text: '54s' }], who: 'lo' },
  { name: 'Mobile smoke, iOS 19', chips: [{ glyph: 'clock', text: '3m 20s' }], who: 'mt' },
];

/** How each step of run 1508 stands. */
export const STEP_FLOW: RunStatus[] = [
  'passed',
  'passed',
  'failed',
  'running',
  'queued',
  'canceled',
];

export type FeedEvent =
  | { lead: 'person'; who: PersonKey; text: string; code?: string; rest?: string; minutes: number }
  | { lead: 'status'; status: RunStatus; text: string; rest: string; minutes: number }
  | { lead: 'retry'; text: string; minutes: number };

export const FEED: FeedEvent[] = [
  {
    lead: 'person',
    who: 'sk',
    text: 'Sam Kade',
    rest: ' started this run on ',
    code: 'main',
    minutes: 12,
  },
  {
    lead: 'status',
    status: 'failed',
    text: 'Contract tests, ledger-service',
    rest: ' failed on the first attempt',
    minutes: 9,
  },
  { lead: 'retry', text: 'Review agent retried the step twice; both attempts failed', minutes: 8 },
  {
    lead: 'person',
    who: 'iv',
    text: 'Ines Varga',
    rest: ' commented: the schema change in #1491 probably broke the fixture, checking with Dov.',
    minutes: 6,
  },
  {
    lead: 'status',
    status: 'running',
    text: 'Browser tests, checkout flow',
    rest: ' started on 4 shards',
    minutes: 3,
  },
];

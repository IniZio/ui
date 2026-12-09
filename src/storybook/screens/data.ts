import type { StatusTone } from '../../components/Status';

export type Run = {
  id: string;
  name: string;
  status: StatusTone;
  statusText: string;
  coverage: number | null;
  duration: string;
  started: string;
};

export const RUNS: Run[] = [
  {
    id: 'run_4182',
    name: 'Fix flaky login test',
    status: 'run',
    statusText: 'Running',
    coverage: 41,
    duration: '1m 12s',
    started: '2 min ago',
  },
  {
    id: 'run_4181',
    name: 'Bump Tailwind to 4.3.5',
    status: 'ok',
    statusText: 'Passed',
    coverage: 92,
    duration: '4m 03s',
    started: '9 min ago',
  },
  {
    id: 'run_4180',
    name: 'Nightly regression across all supported browsers, locales and screen sizes',
    status: 'bad',
    statusText: 'Failed',
    coverage: 71,
    duration: '38m 41s',
    started: 'Today 02:00',
  },
  {
    id: 'run_4179',
    name: 'Add contrast test',
    status: 'ok',
    statusText: 'Passed',
    coverage: 88,
    duration: '48s',
    started: '12 min ago',
  },
  {
    id: 'run_4178',
    name: 'Deploy preview for the checkout redesign',
    status: 'warn',
    statusText: 'Needs review',
    coverage: 64,
    duration: '12m 40s',
    started: '34 min ago',
  },
  {
    id: 'run_4177',
    name: 'Migrate saved items to the account list',
    status: 'ok',
    statusText: 'Passed',
    coverage: 95,
    duration: '6m 18s',
    started: '1 h ago',
  },
  {
    id: 'run_4176',
    name: 'Proof for pull request #488',
    status: 'ok',
    statusText: 'Passed',
    coverage: 83,
    duration: '2m 55s',
    started: '2 h ago',
  },
  {
    id: 'run_4175',
    name: 'Why is the product feed slow on Mondays?',
    status: 'neutral',
    statusText: 'Cancelled',
    coverage: null,
    duration: '5m 02s',
    started: '3 h ago',
  },
  {
    id: 'run_4174',
    name: 'Dependency sweep, Mon 7 Dec',
    status: 'ok',
    statusText: 'Passed',
    coverage: 79,
    duration: '17m 26s',
    started: 'Today 06:30',
  },
  {
    id: 'run_4173',
    name: 'Rotate staging TLS certificates',
    status: 'bad',
    statusText: 'Failed',
    coverage: 52,
    duration: '1m 47s',
    started: 'Today 05:12',
  },
  {
    id: 'run_4172',
    name: 'Search index rebuild',
    status: 'ok',
    statusText: 'Passed',
    coverage: 97,
    duration: '24m 09s',
    started: 'Yesterday',
  },
  {
    id: 'run_4171',
    name: 'Wishlist button, kept after sign-in',
    status: 'ok',
    statusText: 'Passed',
    coverage: 90,
    duration: '8m 31s',
    started: 'Yesterday',
  },
  {
    id: 'run_4170',
    name: 'Update the shipping fee table',
    status: 'neutral',
    statusText: 'Queued',
    coverage: null,
    duration: '0s',
    started: 'Yesterday',
  },
  {
    id: 'run_4169',
    name: 'Accessibility audit of the order history page',
    status: 'warn',
    statusText: 'Needs review',
    coverage: 68,
    duration: '9m 50s',
    started: 'Mon 7 Dec',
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

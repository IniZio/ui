import type { Meta, StoryObj } from '@storybook/react-vite';
import { Fragment, useState } from 'react';
import { PAGES } from '../../storybook/pages';
import '../../storybook/specimen.css';
import { Avatar } from '../Avatar';
import { Byline } from '../Byline';
import { Checkbox } from '../Checkbox';
import { GroupHeader } from '../GroupHeader';
import { Icon } from '../Icon';
import { Button } from '../Button';
import { IconButton } from '../IconButton';
import { Input } from '../Input';
import { Meter } from '../Meter';
import { Priority, type PriorityLevel } from '../Priority';
import { SaveBar } from '../SaveBar';
import { Status, type StatusTone } from '../Status';
import { Tag, type TagHue } from '../Tag';
import { Text } from '../Text';
import { Thumb } from '../Thumb';
import { VisuallyHidden } from '../VisuallyHidden';
import { holdFrame } from '../../storybook/drag-frame';
import {
  Table,
  TableCell,
  TableRow,
  TableSelectAll,
  TableSelectCell,
  TableTitle,
  type TableColumn,
} from './Table';

type RunPick = {
  id: number;
  name: string;
  tone: StatusTone;
  status: string;
  priority: PriorityLevel;
  tag: string;
  hue: TagHue;
  coverage: number | null;
  who: string;
  updated: string;
};

const PICKS: RunPick[] = [
  {
    id: 1504,
    name: 'Ledger service contract tests',
    tone: 'ok',
    status: 'Passed',
    priority: 'medium',
    tag: 'flaky',
    hue: 'amber',
    coverage: 92.8,
    who: 'Dov Almeida',
    updated: '22m ago',
  },
  {
    id: 1505,
    name: 'Refund webhooks retry path',
    tone: 'bad',
    status: 'Failed',
    priority: 'high',
    tag: 'regression',
    hue: 'red',
    coverage: 71.4,
    who: 'Sam Kade',
    updated: '12m ago',
  },
  {
    id: 1508,
    name: 'Checkout flow regression',
    tone: 'run',
    status: 'Running',
    priority: 'low',
    tag: 'perf',
    hue: 'blue',
    coverage: null,
    who: 'Ines Varga',
    updated: 'Just now',
  },
];

function SelectableRuns() {
  const [picked, setPicked] = useState<ReadonlySet<number>>(new Set([1505]));
  const toggle = (id: number, on: boolean) =>
    setPicked((now) => {
      const next = new Set(now);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  const some = picked.size > 0;
  const every = picked.size === PICKS.length;
  return (
    <>
      <Table
        density="compact"
        aria-label="Selectable runs"
        data-selectable=""
        data-frame-select=""
        data-selection-bar="table-selection-bar"
      >
        <thead>
          <tr>
            <TableCell header kind="select">
              <Checkbox
                aria-label="Select all runs"
                data-select-all=""
                checked={every}
                indeterminate={some && !every}
                onChange={(event) =>
                  setPicked(
                    event.currentTarget.checked ? new Set(PICKS.map((p) => p.id)) : new Set(),
                  )
                }
              />
            </TableCell>
            <TableCell header kind="mark">
              <VisuallyHidden>Status</VisuallyHidden>
            </TableCell>
            <TableCell header kind="mark">
              <VisuallyHidden>Priority</VisuallyHidden>
            </TableCell>
            <TableCell header>Run</TableCell>
            <TableCell header>Coverage</TableCell>
            <TableCell header kind="mark">
              <VisuallyHidden>Assignee</VisuallyHidden>
            </TableCell>
            <TableCell header align="end">
              Updated
            </TableCell>
            <TableCell header kind="actions">
              <VisuallyHidden>Actions</VisuallyHidden>
            </TableCell>
          </tr>
        </thead>
        <tbody>
          {PICKS.map((run) => (
            <TableRow key={run.id} interactive selected={picked.has(run.id)}>
              <TableCell kind="select">
                <Checkbox
                  aria-label={`Select run ${run.id}`}
                  data-select-row=""
                  checked={picked.has(run.id)}
                  onChange={(event) => toggle(run.id, event.currentTarget.checked)}
                />
              </TableCell>
              <TableCell kind="mark">
                <Status tone={run.tone}>
                  <VisuallyHidden>{run.status}</VisuallyHidden>
                </Status>
              </TableCell>
              <TableCell kind="mark">
                <Priority level={run.priority} />
              </TableCell>
              <TableCell>
                {run.name} <Tag hue={run.hue}>{run.tag}</Tag>
              </TableCell>
              <TableCell>
                {run.coverage === null ? (
                  '—'
                ) : (
                  <Meter
                    kind="measure"
                    value={run.coverage}
                    label={`Coverage of run ${run.id}`}
                    showValue
                    valueText={`${run.coverage.toFixed(1)}%`}
                  />
                )}
              </TableCell>
              <TableCell kind="mark">
                <Avatar name={run.who} size="sm" />
              </TableCell>
              <TableCell kind="muted" align="end">
                {run.updated}
              </TableCell>
              <TableCell kind="actions">
                <IconButton icon="dots" label={`More actions for run ${run.id}`} size="sm" />
              </TableCell>
            </TableRow>
          ))}
        </tbody>
      </Table>
      <div className="os-table-selection-frame" aria-hidden="true" hidden />
      {some ? (
        <SaveBar
          id="table-selection-bar"
          label="Selection"
          glyph={null}
          message={
            <>
              <span data-selection-count="">{picked.size}</span> selected
            </>
          }
          actions={<Button onClick={() => setPicked(new Set())}>Clear</Button>}
        />
      ) : null}
    </>
  );
}

const EDITS = [
  { change: 'Tighten the retry window', name: 'Staff', note: 'Claude Code' },
  {
    change: 'Rewrite the webhook queue',
    name: 'Staff',
    note: 'Claude Code via the nightly review queue, run on behalf of the release rota',
  },
] as const;

/** A hug column that truncates stops at the xl width. Each Byline cuts its note first, so the cell shows no second ellipsis. */
function HugBylines() {
  return (
    <Table aria-label="Edits by who made them">
      <thead>
        <tr>
          <TableCell header>Change</TableCell>
          <TableCell header width="hug" truncate>
            By
          </TableCell>
        </tr>
      </thead>
      <tbody>
        {EDITS.map((edit) => (
          <TableRow key={edit.change}>
            <TableCell>{edit.change}</TableCell>
            <TableCell width="hug" truncate>
              <Byline name={edit.name} note={edit.note} />
            </TableCell>
          </TableRow>
        ))}
      </tbody>
    </Table>
  );
}

type WidthRun = RunPick & { branch: string; duration: string; selected: boolean };

const WIDTH_RUNS: WidthRun[] = [
  {
    id: 1499,
    name: 'Fraud rules backtest across every merchant region, payment rail, currency pair, card network, issuer country and settlement window, replayed against the whole of last quarter’s traffic and chargebacks',
    tone: 'neutral',
    status: 'Canceled',
    priority: 'low',
    tag: 'perf',
    hue: 'blue',
    coverage: 64.2,
    who: 'Lena Ortiz',
    updated: '1h ago',
    branch: 'exp/velocity-rules',
    duration: '1m 03s',
    selected: false,
  },
  {
    id: 1497,
    name: 'Card network sandbox smoke',
    tone: 'bad',
    status: 'Failed',
    priority: 'high',
    tag: 'infra',
    hue: 'teal',
    coverage: 88.1,
    who: 'Sam Kade',
    updated: '2h ago',
    branch: 'main',
    duration: '4m 40s',
    selected: true,
  },
];

const WIDTH_COLUMNS: readonly TableColumn[] = [
  {},
  {},
  { hide: 'tablet' },
  {},
  {},
  {},
  { hide: 'tablet' },
  { hide: 'tablet' },
  {},
  {},
  {},
];

function WidthHead() {
  return (
    <thead>
      <tr>
        <TableCell header kind="select">
          <VisuallyHidden>Select</VisuallyHidden>
        </TableCell>
        <TableCell header kind="mark">
          <VisuallyHidden>Status</VisuallyHidden>
        </TableCell>
        <TableCell header kind="mark">
          <VisuallyHidden>Priority</VisuallyHidden>
        </TableCell>
        <TableCell header>Run</TableCell>
        <TableCell header>Title</TableCell>
        <TableCell header>Branch</TableCell>
        <TableCell header>Coverage</TableCell>
        <TableCell header align="end">
          Duration
        </TableCell>
        <TableCell header kind="mark">
          <VisuallyHidden>Assignee</VisuallyHidden>
        </TableCell>
        <TableCell header align="end">
          Updated
        </TableCell>
        <TableCell header kind="actions">
          <VisuallyHidden>Actions</VisuallyHidden>
        </TableCell>
      </tr>
    </thead>
  );
}

function WidthRow({ run, id }: { run: WidthRun; id?: string }) {
  return (
    <TableRow id={id} interactive selected={run.selected}>
      <TableCell kind="select">
        <Checkbox aria-label={`Select run ${run.id}`} checked={run.selected} readOnly />
      </TableCell>
      <TableCell kind="mark" part="lead">
        <Status tone={run.tone}>
          <VisuallyHidden>{run.status}</VisuallyHidden>
        </Status>
      </TableCell>
      <TableCell kind="mark">
        <Priority level={run.priority} />
      </TableCell>
      <TableCell kind="id" part="meta">
        #{run.id}
      </TableCell>
      <TableCell part="title">
        <TableTitle labels={<Tag hue={run.hue}>{run.tag}</Tag>}>{run.name}</TableTitle>
      </TableCell>
      <TableCell part="meta" truncate>
        <Tag glyph="git-branch">{run.branch}</Tag>
      </TableCell>
      <TableCell>
        <Meter
          kind="measure"
          value={run.coverage ?? 0}
          label={`Coverage of run ${run.id}`}
          showValue
          valueText={`${(run.coverage ?? 0).toFixed(1)}%`}
        />
      </TableCell>
      <TableCell kind="muted" align="end" part="meta">
        {run.duration}
      </TableCell>
      <TableCell kind="mark" part="trailing">
        <Avatar name={run.who} size="sm" />
      </TableCell>
      <TableCell kind="muted" align="end" part="meta">
        {run.updated}
      </TableCell>
      <TableCell kind="actions">
        <IconButton icon="dots" label={`More actions for run ${run.id}`} size="sm" />
      </TableCell>
    </TableRow>
  );
}

/** Priority, Coverage and Duration give way from 640 to 1023px wide; below 640px each row is a list row, and the selected row turns every lead into its checkbox. */
function RunsByWidth() {
  return (
    <Table density="compact" aria-label="Runs by width" phone="list" columns={WIDTH_COLUMNS}>
      <WidthHead />
      <tbody>
        {WIDTH_RUNS.map((run) => (
          <WidthRow key={run.id} run={run} />
        ))}
      </tbody>
    </Table>
  );
}

const LONG_TITLE = WIDTH_RUNS[0]!.name;

const rowId = (run: WidthRun) => `table-run-${run.id}`;

const BY_STATUS = [
  {
    name: 'Failed',
    glyph: 'circle-x',
    runs: [1491, 1490, 1489].map((id) => ({ ...WIDTH_RUNS[1]!, id, selected: false })),
  },
  {
    name: 'Canceled',
    glyph: 'circle-dot',
    runs: [1488, 1487, 1486].map((id) => ({
      ...WIDTH_RUNS[0]!,
      id,
      name: 'Fraud rules backtest',
      selected: false,
    })),
  },
] as const;

/** One body for each status, under a group header row. Below 640px wide a header sticks under the pane's title bar while its rows scroll past, and the next header takes its place. */
function RunsByStatus() {
  return (
    <Table density="compact" aria-label="Runs by status" phone="list" columns={WIDTH_COLUMNS}>
      <WidthHead />
      {BY_STATUS.map((group) => (
        <tbody key={group.name}>
          <GroupHeader
            as="row"
            colSpan={11}
            name={group.name}
            glyph={group.glyph}
            count={group.runs.length}
            expanded
            controls={group.runs.map(rowId).join(' ')}
          />
          {group.runs.map((run) => (
            <WidthRow key={run.id} run={run} id={rowId(run)} />
          ))}
        </tbody>
      ))}
    </Table>
  );
}

type Sample = {
  state: string;
  label: string;
  id: string;
  name: string;
  duration: string;
  started: string;
  steps: string;
  selected?: boolean;
  disabled?: boolean;
  interactive?: boolean;
  focusable?: boolean;
};

const SAMPLES: Sample[] = [
  {
    state: 'rest',
    label: 'rest',
    id: 'run_8f3a2c',
    name: 'Fix flaky login test',
    duration: '4m 12s',
    started: '2 min ago',
    steps: '12',
  },
  {
    state: 'hover',
    label: 'hover',
    id: 'run_7b91de',
    name: 'Bump Tailwind to 4.3.5',
    duration: '1m 03s',
    started: '9 min ago',
    steps: '8',
    interactive: true,
  },
  {
    state: 'pressed',
    label: 'pressed',
    id: 'run_6c44aa',
    name: 'Add contrast test',
    duration: '0m 48s',
    started: '12 min ago',
    steps: '6',
    interactive: true,
  },
  {
    state: 'focus',
    label: 'focus',
    id: 'run_5e10f7',
    name: 'Deploy preview',
    duration: '12m 40s',
    started: '20 min ago',
    steps: '14',
    interactive: true,
    focusable: true,
  },
  {
    state: 'selected',
    label: 'selected',
    id: 'run_4d72b0',
    name: 'Nightly audit',
    duration: '27m 09s',
    started: '31 min ago',
    steps: '22',
    selected: true,
  },
  {
    state: 'disabled',
    label: 'disabled',
    id: 'run_2b17f8',
    name: 'Archive logs',
    duration: '-',
    started: '2 h ago',
    steps: '-',
    disabled: true,
  },
  {
    state: 'hover',
    label: 'selected · hover',
    id: 'run_3a09c5',
    name: 'Rebase stack',
    duration: '0m 09s',
    started: '1 h ago',
    steps: '3',
    selected: true,
    interactive: true,
  },
  {
    state: 'pressed',
    label: 'selected · pressed',
    id: 'run_19c4e2',
    name: 'Tag release',
    duration: '2m 31s',
    started: '3 h ago',
    steps: '9',
    selected: true,
    interactive: true,
  },
  {
    state: 'hover',
    label: 'static · hover',
    id: 'run_0f5d31',
    name: 'Export report',
    duration: '0m 21s',
    started: '4 h ago',
    steps: '2',
  },
  {
    state: 'hover',
    label: 'selected static · hover',
    id: 'run_0a62b9',
    name: 'Sync labels',
    duration: '0m 05s',
    started: '5 h ago',
    steps: '1',
    selected: true,
  },
];

const meta = {
  title: 'Base Components/Data Display/Table',
  component: Table,
  args: { 'aria-label': 'Runs' },
  argTypes: {
    'aria-label': { control: 'text', description: 'Accessible name of the table.' },
    children: {
      control: false,
      description: 'The thead and tbody, with TableRow and TableCell inside.',
    },
  },
} satisfies Meta<typeof Table>;

export default meta;
type Story = StoryObj<typeof meta>;

function Head() {
  return (
    <thead>
      <tr>
        <TableCell header>State</TableCell>
        <TableCell header>Run</TableCell>
        <TableCell header>Name</TableCell>
        <TableCell header align="end">
          Duration
        </TableCell>
        <TableCell header>Started</TableCell>
        <TableCell header>Steps</TableCell>
      </tr>
    </thead>
  );
}

/** Play with the table name via controls. */
export const Default: Story = {
  render: (args) => (
    <div className="specimen-well">
      <Table {...args}>
        <Head />
        <tbody>
          {SAMPLES.flatMap((row) =>
            row.state === 'rest' || row.state === 'selected'
              ? [
                  <TableRow key={row.id} selected={row.selected} interactive>
                    <TableCell>{row.label}</TableCell>
                    <TableCell kind="id">{row.id}</TableCell>
                    <TableCell>{row.name}</TableCell>
                    <TableCell align="end">{row.duration}</TableCell>
                    <TableCell kind="muted">{row.started}</TableCell>
                    <TableCell kind="numeric">{row.steps}</TableCell>
                  </TableRow>,
                ]
              : [],
          )}
        </tbody>
      </Table>
    </div>
  ),
};

const LINKED = [
  { state: 'rest', name: 'Ledger migration plan.pdf', kind: 'PDF' },
  { state: 'hover', name: 'Refund webhooks notes.md', kind: 'Markdown' },
  { state: 'pressed', name: 'Design review, December.board', kind: 'Board' },
  { state: 'focus', name: 'checkout-web build log.txt', kind: 'Text' },
  {
    state: 'rest',
    name: 'Quarterly reconciliation across every merchant region and settlement window, replayed.pdf',
    kind: 'PDF',
  },
] as const;

/** Titles that are links: each keeps the title's look and ellipsis, and underlines on hover. The row stays the caller's. */
function LinkedFiles() {
  return (
    <Table aria-label="Linked files">
      <thead>
        <tr>
          <TableCell header>Name</TableCell>
          <TableCell header>Kind</TableCell>
        </tr>
      </thead>
      <tbody>
        {LINKED.map((file) => (
          <TableRow key={file.name}>
            <TableCell part="title">
              <TableTitle href={`#${file.state}`} data-state={file.state}>
                {file.name}
              </TableTitle>
            </TableCell>
            <TableCell kind="muted">{file.kind}</TableCell>
          </TableRow>
        ))}
      </tbody>
    </Table>
  );
}

const LONG_NAME =
  'Quarterly reconciliation across every merchant region and settlement window, replayed';

const ROW_LINKED = [
  { slug: 'ledger', name: 'Ledger migration plan.pdf', kind: 'PDF' },
  { slug: 'refunds', name: 'Refund webhooks notes.md', kind: 'Markdown' },
  {
    slug: 'reconciliation',
    name: 'Quarterly reconciliation across every merchant region and settlement window, replayed.pdf',
    kind: 'PDF',
  },
] as const;

/** Titles whose link covers the row: a press anywhere on the row follows it, the title does not underline, the row fills on hover and the focus ring goes round the row. The button in the last cell keeps its own press. */
function RowLinkedFiles() {
  return (
    <Table aria-label="Files that open as a row">
      <thead>
        <tr>
          <TableCell header>Name</TableCell>
          <TableCell header align="end">
            <VisuallyHidden>Download</VisuallyHidden>
          </TableCell>
        </tr>
      </thead>
      <tbody>
        {ROW_LINKED.map((file) => (
          <TableRow key={file.slug}>
            <TableCell part="title">
              <TableTitle href={`#${file.slug}`} covers="row">
                {file.name}
              </TableTitle>
            </TableCell>
            <TableCell align="end" part="trailing">
              <Button size="sm" aria-label={`Download ${file.name}`}>
                Download
              </Button>
            </TableCell>
          </TableRow>
        ))}
      </tbody>
    </Table>
  );
}

const STICKY_RUNS = [
  { id: 'run_8f3a2c', name: 'Fix flaky login test', started: '2 min ago' },
  { id: 'run_7b91de', name: 'Bump Tailwind to 4.3.5', started: '9 min ago' },
  { id: 'run_6c44aa', name: 'Add contrast test', started: '12 min ago' },
] as const;

/** Column heads that stay under the pane's title bar while the rows scroll, on the pane's paper with their hairline. */
function StickyRuns() {
  return (
    <Table aria-label="Runs with sticky heads" stickyHead>
      <thead>
        <tr>
          <TableCell header>Run</TableCell>
          <TableCell header>Name</TableCell>
          <TableCell header>Started</TableCell>
        </tr>
      </thead>
      <tbody>
        {STICKY_RUNS.map((run) => (
          <TableRow key={run.id}>
            <TableCell kind="id">{run.id}</TableCell>
            <TableCell>{run.name}</TableCell>
            <TableCell kind="muted">{run.started}</TableCell>
          </TableRow>
        ))}
      </tbody>
    </Table>
  );
}

const STICKY_GROUPS = [
  {
    name: 'Running',
    glyph: 'circle-dot',
    runs: [
      { id: 'run_5a01c2', name: 'Checkout flow regression', started: '1 min ago' },
      { id: 'run_5a02d7', name: 'Refund webhooks', started: '3 min ago' },
      { id: 'run_5a03e1', name: 'Ledger contract tests', started: '4 min ago' },
      { id: 'run_5a04f9', name: 'Payments nightly', started: '6 min ago' },
    ],
  },
  {
    name: 'Queued',
    glyph: 'circle-dashed',
    runs: [
      { id: 'run_5b01a4', name: 'Visual diff on checkout', started: '8 min ago' },
      { id: 'run_5b02b8', name: 'Lint and format', started: '9 min ago' },
      { id: 'run_5b03c3', name: 'Stale preview deploy', started: '11 min ago' },
    ],
  },
] as const;

const STICKY_COLUMNS: readonly TableColumn[] = [{}, {}, { hide: 'tablet' }];

/** Group heads that stick under the pane's title bar while their group's rows scroll, on the pane's paper, until the next head takes their place. In a table with stickyHead they sit right under the column heads. */
function StickyGroups() {
  return (
    <Table
      aria-label="Runs with sticky group heads"
      density="compact"
      phone="list"
      columns={STICKY_COLUMNS}
    >
      <thead>
        <tr>
          <TableCell header>Run</TableCell>
          <TableCell header>Name</TableCell>
          <TableCell header>Started</TableCell>
        </tr>
      </thead>
      {STICKY_GROUPS.map((group) => (
        <tbody key={group.name}>
          <GroupHeader
            as="row"
            colSpan={3}
            sticky
            name={group.name}
            glyph={group.glyph}
            count={group.runs.length}
            expanded
            controls={group.runs.map((run) => run.id).join(' ')}
          />
          {group.runs.map((run) => (
            <TableRow key={run.id} id={run.id}>
              <TableCell kind="id" part="meta">
                {run.id}
              </TableCell>
              <TableCell part="title">{run.name}</TableCell>
              <TableCell kind="muted" part="meta">
                {run.started}
              </TableCell>
            </TableRow>
          ))}
        </tbody>
      ))}
    </Table>
  );
}

const LINED_RUNS = [
  { ...STICKY_RUNS[0], name: LONG_TITLE },
  STICKY_RUNS[1],
  STICKY_RUNS[2],
] as const;

/** Rows with a hairline under each one, the last included, square ends and a hover fill that runs edge to edge. The list row on a phone gets the same line. */
function LinedRuns() {
  return (
    <Table aria-label="Runs with lined rows" rows="lined" density="compact" phone="list">
      <thead>
        <tr>
          <TableCell header>Name</TableCell>
          <TableCell header>Started</TableCell>
        </tr>
      </thead>
      <tbody>
        {LINED_RUNS.map((run) => (
          <TableRow key={run.id} interactive>
            <TableCell part="title">
              <TableTitle>{run.name}</TableTitle>
            </TableCell>
            <TableCell kind="muted" part="meta">
              {run.started}
            </TableCell>
          </TableRow>
        ))}
      </tbody>
    </Table>
  );
}

const EXACT_COLUMNS: readonly TableColumn[] = [
  { width: 232 },
  { width: 156 },
  { hide: 'tablet' },
  { width: 48 },
  {},
];

const EXACT_ROWS = [
  {
    name: LONG_TITLE,
    starts: 'Every weekday at 02:00 UTC',
    runs: 'every repository',
    age: '3d',
    next: 'Tomorrow, 02:00',
  },
  {
    name: 'Fraud rules backtest across every merchant region and settlement window',
    starts: 'On a pull request that touches the rules directory',
    runs: 'ledger-service, refund-webhooks, checkout-web, card-network-sandbox',
    age: '12h',
    next: 'When the next pull request opens against the main branch',
  },
] as const;

/** Columns with an exact width: 232, 156 and 48px, while the two without one share the rest. A truncate cell cuts with an ellipsis in its column, a meta cell of the list table too. */
function ExactColumns() {
  return (
    <Table
      aria-label="Columns with an exact width"
      density="compact"
      phone="list"
      columns={EXACT_COLUMNS}
    >
      <thead>
        <tr>
          <TableCell header>Name</TableCell>
          <TableCell header>Starts</TableCell>
          <TableCell header>Runs on</TableCell>
          <TableCell header align="end">
            Age
          </TableCell>
          <TableCell header>Next</TableCell>
        </tr>
      </thead>
      <tbody>
        {EXACT_ROWS.map((row) => (
          <TableRow key={row.name}>
            <TableCell part="title">
              <TableTitle>{row.name}</TableTitle>
            </TableCell>
            <TableCell part="meta" truncate>
              {row.starts}
            </TableCell>
            <TableCell truncate>{row.runs}</TableCell>
            <TableCell part="meta" kind="muted" align="end">
              {row.age}
            </TableCell>
            <TableCell kind="muted" truncate>
              {row.next}
            </TableCell>
          </TableRow>
        ))}
      </tbody>
    </Table>
  );
}

const SAVED_COLUMNS: readonly TableColumn[] = [{}, {}, { hide: 'tablet' }, {}, {}];

const SAVED = [
  { name: LONG_TITLE, starts: 'Every weekday', last: 'Passed', age: '3d' },
  { name: 'Fraud rules backtest', starts: 'On a pull request', last: '', age: '12h' },
  {
    name: 'Nightly regression',
    starts: 'Daily',
    last: 'Failed on the browser matrix step after two retries',
    age: '7d',
  },
] as const;

/** List rows on a phone with a button in the last cell, which centres on the row and makes it grow to fit; a meta cell aligned to the end, which sits at the end of the second line; an empty meta cell, which leaves no dot behind; and a long truncate meta cell, which ends in an ellipsis before the end cell. */
function SavedList() {
  return (
    <Table aria-label="Saved tasks" density="compact" phone="list" columns={SAVED_COLUMNS}>
      <thead>
        <tr>
          <TableCell header>Name</TableCell>
          <TableCell header>Starts</TableCell>
          <TableCell header>Last run</TableCell>
          <TableCell header align="end">
            Age
          </TableCell>
          <TableCell header align="end">
            <VisuallyHidden>Run</VisuallyHidden>
          </TableCell>
        </tr>
      </thead>
      <tbody>
        {SAVED.map((task) => (
          <TableRow key={task.name}>
            <TableCell part="title">
              <TableTitle>{task.name}</TableTitle>
            </TableCell>
            <TableCell kind="muted" part="meta">
              {task.starts}
            </TableCell>
            <TableCell kind="muted" part="meta" truncate>
              {task.last}
            </TableCell>
            <TableCell kind="muted" align="end" part="meta">
              {task.age}
            </TableCell>
            <TableCell align="end" part="trailing">
              <Button size="sm" aria-label={`Run ${task.name}`}>
                Run
              </Button>
            </TableCell>
          </TableRow>
        ))}
      </tbody>
    </Table>
  );
}

const AGED_RUNS = [
  {
    name: LONG_TITLE,
    branch: 'exp/velocity-rules-for-every-merchant-region',
    age: '9m',
    truncate: false,
  },
  {
    name: 'Backfill missing invoice ids for every merchant region and settlement window',
    branch: 'backfill-invoice-ids',
    age: '2h',
    truncate: true,
  },
] as const;

const AGED_COLUMNS: readonly TableColumn[] = [{}, {}, { hide: 'tablet' }, {}];

/** List rows on a phone whose trailing cell holds only an age: the age stays on the first line and the branch under it runs to the row's end. The first title takes two lines; the second truncates, so it is one line that ends in an ellipsis. Branch gives way at tablet width. */
function AgedRuns() {
  return (
    <Table aria-label="Runs by age" density="compact" phone="list" columns={AGED_COLUMNS}>
      <thead>
        <tr>
          <TableCell header kind="mark">
            <VisuallyHidden>Status</VisuallyHidden>
          </TableCell>
          <TableCell header>Name</TableCell>
          <TableCell header>Branch</TableCell>
          <TableCell header align="end">
            Age
          </TableCell>
        </tr>
      </thead>
      <tbody>
        {AGED_RUNS.map((run) => (
          <TableRow key={run.name}>
            <TableCell kind="mark" part="lead">
              <Status tone="ok">
                <VisuallyHidden>Passed</VisuallyHidden>
              </Status>
            </TableCell>
            <TableCell part="title" truncate={run.truncate}>
              <TableTitle>{run.name}</TableTitle>
            </TableCell>
            <TableCell kind="muted" part="meta" truncate>
              {run.branch}
            </TableCell>
            <TableCell kind="muted" align="end" part="trailing">
              {run.age}
            </TableCell>
          </TableRow>
        ))}
      </tbody>
    </Table>
  );
}

const INLINE_LABELS = [
  { name: LONG_NAME, tag: 'finance', hue: 'teal', updated: 'Yesterday', placement: 'below' },
  { name: 'Release notes', tag: 'docs', hue: 'blue', updated: '2h ago', placement: 'inline' },
  { name: LONG_NAME, tag: 'finance', hue: 'teal', updated: 'Yesterday', placement: 'inline' },
] as const;

/** Labels in a list row on a phone: first below the title, as before, then on the title's line, with a short title and with a long one that ends in an ellipsis while its label stays whole. */
function InlineLabelFiles() {
  return (
    <Table aria-label="Files with inline labels" density="compact" phone="list">
      <thead>
        <tr>
          <TableCell header>Name</TableCell>
          <TableCell header>Updated</TableCell>
        </tr>
      </thead>
      <tbody>
        {INLINE_LABELS.map((file) => (
          <TableRow key={file.name + file.placement}>
            <TableCell part="title">
              <TableTitle
                labelsPlacement={file.placement}
                labels={<Tag hue={file.hue}>{file.tag}</Tag>}
              >
                {file.name}
              </TableTitle>
            </TableCell>
            <TableCell kind="muted" part="meta">
              {file.updated}
            </TableCell>
          </TableRow>
        ))}
      </tbody>
    </Table>
  );
}

const RECORD_COLUMNS: readonly TableColumn[] = [
  {},
  {},
  { hide: 'below-1200' },
  { hide: 'below-900' },
  {},
];

const REPOSITORIES = [
  {
    name: 'ledger-service',
    note: '1 needs review · 2 items',
    rows: [
      {
        title: 'Retry settlement batches on timeout',
        outcome: 'Merged after review',
        branch: 'retry-settlement',
        reviewer: 'Dov Almeida',
        updated: '2h',
      },
      {
        title: 'Backfill missing invoice ids',
        outcome: 'Needs review',
        branch: 'backfill-invoice-ids',
        reviewer: 'Sam Kade',
        updated: '1d',
      },
    ],
  },
  {
    name: 'checkout-web',
    note: '1 item',
    rows: [
      {
        title: 'Fix tax rounding in the cart summary',
        outcome: 'Merged',
        branch: 'cart-tax-rounding',
        reviewer: 'Ines Varga',
        updated: '3d',
      },
    ],
  },
] as const;

/** A record list grouped by repository. Each head has no toggle, a note after its count and no fill, and a hairline under it. The titles are strong, so they lead the muted outcome. The Branch column gives way below 1200px wide and Reviewer below 900. */
function RecordsByRepository() {
  return (
    <Table
      aria-label="Records by repository"
      density="compact"
      phone="list"
      rows="lined"
      columns={RECORD_COLUMNS}
    >
      <thead>
        <tr>
          <TableCell header>Task</TableCell>
          <TableCell header>Outcome</TableCell>
          <TableCell header>Branch</TableCell>
          <TableCell header>Reviewer</TableCell>
          <TableCell header align="end">
            Updated
          </TableCell>
        </tr>
      </thead>
      {REPOSITORIES.map((repository) => (
        <tbody key={repository.name}>
          <GroupHeader
            as="row"
            colSpan={5}
            collapsible={false}
            surface="plain"
            name={repository.name}
            glyph="git-branch"
            count={repository.rows.length}
            note={repository.note}
          />
          {repository.rows.map((row) => (
            <TableRow key={row.title} interactive>
              <TableCell part="title">
                <TableTitle strong>{row.title}</TableTitle>
              </TableCell>
              <TableCell part="meta" kind="muted">
                {row.outcome}
              </TableCell>
              <TableCell kind="muted">{row.branch}</TableCell>
              <TableCell>{row.reviewer}</TableCell>
              <TableCell part="meta" kind="muted" align="end">
                {row.updated}
              </TableCell>
            </TableRow>
          ))}
        </tbody>
      ))}
    </Table>
  );
}

const SHARE_COLUMNS: readonly TableColumn[] = [
  { width: 232 },
  { width: 156 },
  { width: '30%' },
  { width: 48 },
  {},
];

const SHARE_ROWS = [
  {
    task: 'Retry settlement batches on timeout',
    outcome: 'Merged after review',
    branch: 'retry-settlement-batches-on-timeout',
    age: '2h',
    reviewer: 'Dov Almeida',
  },
  {
    task: 'Backfill missing invoice ids',
    outcome: 'Needs review',
    branch: 'backfill-invoice-ids',
    age: '1d',
    reviewer: 'Sam Kade',
  },
] as const;

/** Columns of mixed widths: 232, 156 and 48px exact, one that is 30% of the table, and one with no width that takes the rest. The shares keep the table inside its pane. */
function SharedColumns() {
  return (
    <Table aria-label="Columns with a share" density="compact" columns={SHARE_COLUMNS}>
      <thead>
        <tr>
          <TableCell header>Task</TableCell>
          <TableCell header>Outcome</TableCell>
          <TableCell header>Branch</TableCell>
          <TableCell header align="end">
            Age
          </TableCell>
          <TableCell header>Reviewer</TableCell>
        </tr>
      </thead>
      <tbody>
        {SHARE_ROWS.map((row) => (
          <TableRow key={row.task}>
            <TableCell truncate>{row.task}</TableCell>
            <TableCell truncate>{row.outcome}</TableCell>
            <TableCell kind="muted" truncate>
              {row.branch}
            </TableCell>
            <TableCell kind="muted" align="end">
              {row.age}
            </TableCell>
            <TableCell truncate>{row.reviewer}</TableCell>
          </TableRow>
        ))}
      </tbody>
    </Table>
  );
}

const LEAD_FILES = [
  { name: LONG_NAME, updated: 'Yesterday' },
  { name: 'Release notes', updated: '2h ago' },
] as const;

/** List rows on a phone with a lead cell: a status glyph, then a micro Thumb. The lead column is as wide as its cell, at least 20px, with 8px before the title. */
function LeadFiles() {
  return (
    <>
      {(['glyph', 'thumb'] as const).map((lead) => (
        <Table key={lead} aria-label={`Files with a ${lead} lead`} density="compact" phone="list">
          <thead>
            <tr>
              <TableCell header kind={lead === 'thumb' ? 'thumb' : 'mark'}>
                <VisuallyHidden>Lead</VisuallyHidden>
              </TableCell>
              <TableCell header>Name</TableCell>
              <TableCell header>Updated</TableCell>
            </tr>
          </thead>
          <tbody>
            {LEAD_FILES.map((file) => (
              <TableRow key={file.name}>
                <TableCell kind={lead === 'thumb' ? 'thumb' : 'mark'} part="lead">
                  {lead === 'thumb' ? (
                    <Thumb alt="" fallback={<Icon name="file-text" />} />
                  ) : (
                    <Status tone="ok">
                      <VisuallyHidden>Passed</VisuallyHidden>
                    </Status>
                  )}
                </TableCell>
                <TableCell part="title">
                  <TableTitle>{file.name}</TableTitle>
                </TableCell>
                <TableCell kind="muted" part="meta">
                  {file.updated}
                </TableCell>
              </TableRow>
            ))}
          </tbody>
        </Table>
      ))}
    </>
  );
}

/** Line cells in a list row on a phone: a muted note under the meta line, two that stack, a row with no meta text, and one that holds a control. A line cell wraps here even with truncate, and from 640px wide it is an ordinary cell that cuts with an ellipsis. */
function LineBuilds() {
  return (
    <Table aria-label="Builds with notes" density="compact" phone="list" rows="lined">
      <thead>
        <tr>
          <TableCell header>Build</TableCell>
          <TableCell header>Branch</TableCell>
          <TableCell header>Age</TableCell>
          <TableCell header>Note</TableCell>
        </tr>
      </thead>
      <tbody>
        <TableRow>
          <TableCell part="title">
            <TableTitle>Build 4812</TableTitle>
          </TableCell>
          <TableCell kind="muted" part="meta">
            main
          </TableCell>
          <TableCell kind="muted" part="meta">
            3m ago
          </TableCell>
          <TableCell kind="muted" part="line">
            Failed at step 4 of 6: migrate exited with code 1 on db-eu-02.internal after three
            retries. The log has the failing statement.
          </TableCell>
        </TableRow>
        <TableRow>
          <TableCell part="title">
            <TableTitle>Build 4811</TableTitle>
          </TableCell>
          <TableCell kind="muted" part="meta">
            main
          </TableCell>
          <TableCell kind="muted" part="meta">
            1h ago
          </TableCell>
          <TableCell part="line" truncate>
            Deployed to staging-eu-01.internal at version 2.14.0-rc.3, then smoke-tested against the
            eu-west health endpoints before the release was marked ready.
          </TableCell>
        </TableRow>
        <TableRow>
          <TableCell part="title">
            <TableTitle>Build 4810</TableTitle>
          </TableCell>
          <TableCell kind="muted" part="meta" />
          <TableCell kind="muted" part="meta" />
          <TableCell part="line">Cancelled by a newer push before step 2 started.</TableCell>
        </TableRow>
        <TableRow>
          <TableCell part="title">
            <TableTitle>Build 4809</TableTitle>
          </TableCell>
          <TableCell kind="muted" part="meta">
            release
          </TableCell>
          <TableCell kind="muted" part="meta">
            2h ago
          </TableCell>
          <TableCell part="line">
            <Input
              size="sm"
              aria-label="Note for build 4809"
              defaultValue="Hold until the nightly"
            />
          </TableCell>
        </TableRow>
      </tbody>
    </Table>
  );
}

/** A line cell that starts at the row's left edge, next to the same note starting at the title, in rows led by a micro Thumb. */
function LineFromRowStart() {
  return (
    <>
      {(['title', 'row'] as const).map((start) => (
        <Table
          key={start}
          aria-label={`Files with a note from the ${start}`}
          density="compact"
          phone="list"
          rows="lined"
        >
          <thead>
            <tr>
              <TableCell header kind="thumb">
                <VisuallyHidden>Lead</VisuallyHidden>
              </TableCell>
              <TableCell header>Name</TableCell>
              <TableCell header>Updated</TableCell>
              <TableCell header>Note</TableCell>
            </tr>
          </thead>
          <tbody>
            {LEAD_FILES.map((file) => (
              <TableRow key={file.name}>
                <TableCell kind="thumb" part="lead">
                  <Thumb alt="" fallback={<Icon name="file-text" />} />
                </TableCell>
                <TableCell part="title">
                  <TableTitle>{file.name}</TableTitle>
                </TableCell>
                <TableCell kind="muted" part="meta">
                  {file.updated}
                </TableCell>
                <TableCell kind="muted" lineStart={start} part="line">
                  Shared with the whole organisation, so anyone with the link can open it and leave
                  comments until the link is turned off.
                </TableCell>
              </TableRow>
            ))}
          </tbody>
        </Table>
      ))}
    </>
  );
}

/** Meta cells with an end cell: it sits at the end of the meta line wherever it is in the row, so the first cell of the others has no dot, in either order. */
function MetaEndBuilds() {
  return (
    <Table aria-label="Builds with a duration" density="compact" phone="list" rows="lined">
      <thead>
        <tr>
          <TableCell header>Build</TableCell>
          <TableCell header align="end">
            Duration
          </TableCell>
          <TableCell header>Branch</TableCell>
          <TableCell header>Age</TableCell>
        </tr>
      </thead>
      <tbody>
        {(['first', 'last'] as const).map((place) => {
          const duration = (
            <TableCell align="end" kind="muted" part="meta">
              2m 10s
            </TableCell>
          );
          return (
            <TableRow key={place}>
              <TableCell part="title">
                <TableTitle>Build {place === 'first' ? 4812 : 4811}</TableTitle>
              </TableCell>
              {place === 'first' && duration}
              <TableCell kind="muted" part="meta">
                main
              </TableCell>
              <TableCell kind="muted" part="meta">
                3m ago
              </TableCell>
              {place === 'last' && duration}
            </TableRow>
          );
        })}
      </tbody>
    </Table>
  );
}

/** Two tables with a row menu: one shows it on hover and focus, the other at rest. */
function RowMenus() {
  return (
    <>
      {(['hover', 'always'] as const).map((when) => (
        <Table key={when} aria-label={`Runs with the row menu on ${when}`} rowActions={when}>
          <thead>
            <tr>
              <TableCell header>Run</TableCell>
              <TableCell header>Name</TableCell>
              <TableCell header kind="actions">
                <VisuallyHidden>Actions</VisuallyHidden>
              </TableCell>
            </tr>
          </thead>
          <tbody>
            {PICKS.slice(0, 3).map((run) => (
              <TableRow key={run.id}>
                <TableCell kind="id">{run.id}</TableCell>
                <TableCell>{run.name}</TableCell>
                <TableCell kind="actions">
                  <IconButton
                    icon="dots"
                    label={`More actions for run ${run.id} in the ${when} table`}
                    size="sm"
                  />
                </TableCell>
              </TableRow>
            ))}
          </tbody>
        </Table>
      ))}
    </>
  );
}

const DETAIL_BUILDS = [
  {
    id: 'build-4812',
    name: 'Build 4812',
    branch: 'main',
    log: 'step 4/6 migrate: connection to db-eu-02.internal:5432 refused. Retrying in 30s (attempt 3 of 3). step 4/6 migrate: giving up after 90s, exit code 1.',
  },
  {
    id: 'build-4811',
    name: 'Build 4811',
    branch: 'release',
    log: 'step 6/6 deploy: staging-eu-01.internal is running version 2.14.0-rc.3. Health check passed in 4s.',
  },
] as const;

/** Rows that each own a detail row, such as a build log, in a table with lined rows, as a list on a phone. The row before an open detail row draws no hairline, and the detail row draws it. The button opens and hides the log, and a hidden one takes no space. */
function DetailBuilds() {
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set(['build-4812']));
  const toggle = (id: string) =>
    setOpen((now) => {
      const next = new Set(now);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  return (
    <Table aria-label="Builds with logs" rows="lined" density="compact" phone="list">
      <thead>
        <tr>
          <TableCell header>Build</TableCell>
          <TableCell header>Branch</TableCell>
          <TableCell header>Log</TableCell>
        </tr>
      </thead>
      <tbody>
        {DETAIL_BUILDS.flatMap((build) => [
          <TableRow key={build.id}>
            <TableCell part="title">
              <TableTitle>{build.name}</TableTitle>
            </TableCell>
            <TableCell kind="muted" part="meta">
              {build.branch}
            </TableCell>
            <TableCell part="trailing">
              <Button
                size="sm"
                aria-expanded={open.has(build.id)}
                aria-controls={`${build.id}-log`}
                onClick={() => toggle(build.id)}
              >
                {open.has(build.id) ? 'Hide log' : 'Show log'}
              </Button>
            </TableCell>
          </TableRow>,
          <TableRow
            key={`${build.id}-log`}
            id={`${build.id}-log`}
            detail
            hidden={!open.has(build.id)}
          >
            <TableCell colSpan={3}>{build.log}</TableCell>
          </TableRow>,
        ])}
      </tbody>
    </Table>
  );
}

const SETTINGS = [
  { key: 'API_BASE_URL', value: 'https://api.example.internal', scope: 'Production' },
  { key: 'CACHE_TTL_SECONDS', value: '300', scope: 'All environments' },
  { key: 'DATABASE_HOST', value: 'db-eu-02.internal', scope: 'Staging' },
] as const;

/** Row headers: the first cell of each row is a th with scope row, drawn as a body cell of its row, in a lined compact table and a default one. The column heads stay heads. */
function SettingsWithRowHeaders() {
  return (
    <>
      {(['lined', 'default'] as const).map((kind) => (
        <Table
          key={kind}
          aria-label={`Settings, ${kind}`}
          rows={kind === 'lined' ? 'lined' : 'rounded'}
          density={kind === 'lined' ? 'compact' : 'default'}
        >
          <thead>
            <tr>
              <TableCell header>Key</TableCell>
              <TableCell header>Value</TableCell>
              <TableCell header>Scope</TableCell>
            </tr>
          </thead>
          <tbody>
            {SETTINGS.map((setting) => (
              <TableRow key={setting.key}>
                <TableCell header scope="row">
                  {setting.key}
                </TableCell>
                <TableCell>{setting.value}</TableCell>
                <TableCell kind="muted">{setting.scope}</TableCell>
              </TableRow>
            ))}
          </tbody>
        </Table>
      ))}
    </>
  );
}

/** The same settings as a phone list, the key heading each row as its title, with the value and scope under it. */
function SettingsListWithRowHeaders() {
  return (
    <Table aria-label="Settings as a list" phone="list" rows="lined" density="compact">
      <thead>
        <tr>
          <TableCell header>Key</TableCell>
          <TableCell header>Value</TableCell>
          <TableCell header>Scope</TableCell>
        </tr>
      </thead>
      <tbody>
        <GroupHeader
          as="row"
          colSpan={3}
          name="Environment"
          note="Read at start, so a change takes effect on the next deploy"
          wrap
          collapsible={false}
        />
        {SETTINGS.map((setting) => (
          <TableRow key={setting.key}>
            <TableCell header scope="row" part="title">
              {setting.key}
            </TableCell>
            <TableCell part="meta">{setting.value}</TableCell>
            <TableCell part="meta" kind="muted">
              {setting.scope}
            </TableCell>
          </TableRow>
        ))}
      </tbody>
    </Table>
  );
}

const PREVIEWS: { name: string; kind: string; src?: string }[] = [
  { name: 'Checkout flow, Android', kind: 'Board', src: PAGES[0] },
  { name: 'Ledger migration plan', kind: 'Document', src: PAGES[1] },
  { name: 'Support call notes', kind: 'Document' },
];

/** A thumb column: a micro Thumb at the start of each row, and its fallback glyph where a file has no picture. */
function FilesWithPreviews() {
  return (
    <Table aria-label="Files with previews">
      <thead>
        <tr>
          <TableCell header kind="thumb">
            <VisuallyHidden>Preview</VisuallyHidden>
          </TableCell>
          <TableCell header>Name</TableCell>
          <TableCell header>Kind</TableCell>
        </tr>
      </thead>
      <tbody>
        {PREVIEWS.map((file) => (
          <TableRow key={file.name}>
            <TableCell kind="thumb">
              <Thumb src={file.src} alt="" fallback={<Icon name="file-text" />} />
            </TableCell>
            <TableCell>{file.name}</TableCell>
            <TableCell kind="muted">{file.kind}</TableCell>
          </TableRow>
        ))}
      </tbody>
    </Table>
  );
}

/** A table with every column width and a truncating cell in each, then a list grouped by status under header rows, which stick under the title bar on a phone while their group scrolls, then heads, id, numeric and muted columns, then one row per state: rest, hover, pressed, focus, selected, disabled, then a selectable table with the select, mark and actions columns, one row selected, a select-all that shows a dash, and the selection bar, then a table whose Priority, Coverage and Duration give way at tablet width and whose rows are list rows on a phone, then titles that are links at rest, hovered, pressed and focused, and one cut by its ellipsis, then titles whose link covers the row, with a button in the last cell, then a table whose column heads stick, then one whose group heads stick while their rows scroll, then a table with lined rows, then a table with columns of an exact width, then list rows with a button, an end meta cell and an empty one, then list rows whose trailing cell holds only an age, then a record list grouped by repository under heads with a note and no toggle, whose Branch column gives way below 1200px wide and Reviewer below 900, then a table with exact widths and a share, then a thumb column with two pictures and a fallback. Only a row marked interactive fills on hover and press, so the static rows stay flat while forced to hover. */
export const AllVariants: Story = {
  render: (args) => (
    <div className="specimen-well">
      <Table aria-label="Column widths">
        <thead>
          <tr>
            <TableCell header width="hug">
              Hug
            </TableCell>
            <TableCell header width="xs">
              xs
            </TableCell>
            <TableCell header width="sm">
              sm
            </TableCell>
            <TableCell header width="md">
              md
            </TableCell>
            <TableCell header width="lg">
              lg
            </TableCell>
            <TableCell header width="xl">
              xl
            </TableCell>
            <TableCell header width="fill">
              fill
            </TableCell>
          </tr>
        </thead>
        <tbody>
          <TableRow>
            <TableCell>run_8f3a2c</TableCell>
            <TableCell>12</TableCell>
            <TableCell>Passed</TableCell>
            <TableCell truncate>Nightly regression across all supported browsers</TableCell>
            <TableCell truncate>
              Nightly regression across all supported browsers and locales
            </TableCell>
            <TableCell truncate>
              Nightly regression across all supported browsers, locales and screen sizes
            </TableCell>
            <TableCell truncate>
              Nightly regression across all supported browsers, locales and screen sizes, then a
              long second sentence that no column can fit
            </TableCell>
          </TableRow>
        </tbody>
      </Table>
      <HugBylines />
      <RunsByStatus />
      <Table {...args}>
        <Head />
        <tbody>
          {SAMPLES.map((row) => (
            <TableRow
              key={row.id}
              selected={row.selected}
              disabled={row.disabled}
              interactive={row.interactive}
              tabIndex={row.focusable ? 0 : undefined}
              data-state={row.state}
            >
              <TableCell>{row.label}</TableCell>
              <TableCell kind="id">{row.id}</TableCell>
              <TableCell>{row.name}</TableCell>
              <TableCell align="end">{row.duration}</TableCell>
              <TableCell kind="muted">{row.started}</TableCell>
              <TableCell kind="numeric">{row.steps}</TableCell>
            </TableRow>
          ))}
        </tbody>
      </Table>
      <SelectableRuns />
      <RunsByWidth />
      <LinkedFiles />
      <RowLinkedFiles />
      <StickyRuns />
      <StickyGroups />
      <LinedRuns />
      <ExactColumns />
      <SavedList />
      <AgedRuns />
      <RecordsByRepository />
      <SharedColumns />
      <FilesWithPreviews />
      <TreeFiles rich={false} />
    </div>
  ),
  parameters: {
    controls: { disable: true },
    pseudo: {
      hover: '[data-state="hover"]',
      active: '[data-state="pressed"]',
      focusVisible: '[data-state="focus"]',
    },
  },
};

const FILES = [
  { name: 'checkout-android', kind: 'Build', updated: '2h ago' },
  { name: 'checkout-web', kind: 'Build', updated: '5h ago' },
  { name: 'Ledger migration plan', kind: 'Document', updated: 'Yesterday' },
  { name: 'Refund webhooks notes', kind: 'Document', updated: 'Mon' },
  { name: 'Design review, December', kind: 'Board', updated: 'Dec 1' },
] as const;

function SelectableFiles() {
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set(['checkout-web']));
  return (
    <Table
      aria-label="Files"
      density="compact"
      phone="list"
      selection={{
        rows: FILES.map((file) => file.name),
        selected,
        onSelectedChange: setSelected,
      }}
    >
      <thead>
        <tr>
          <TableSelectAll label="Select all files" />
          <TableCell header width="fill">
            Name
          </TableCell>
          <TableCell header width="sm">
            Kind
          </TableCell>
          <TableCell header align="end" width="sm">
            Updated
          </TableCell>
          <TableCell header kind="actions">
            <VisuallyHidden>Actions</VisuallyHidden>
          </TableCell>
        </tr>
      </thead>
      <tbody>
        {FILES.map((file) => (
          <TableRow key={file.name} value={file.name}>
            <TableSelectCell label={`Select ${file.name}`} />
            <TableCell part="title">
              <TableTitle>{file.name}</TableTitle>
            </TableCell>
            <TableCell kind="muted" part="meta">
              {file.kind}
            </TableCell>
            <TableCell kind="muted" align="end" part="meta">
              {file.updated}
            </TableCell>
            <TableCell kind="actions">
              <IconButton icon="dots" label={`Actions for ${file.name}`} size="sm" />
            </TableCell>
          </TableRow>
        ))}
      </tbody>
    </Table>
  );
}

/** A table with selection: a click selects one row, Cmd or Ctrl adds or drops one, Shift selects a range. The rows are one tab stop; the arrow keys, Home and End move along them with the selection, Shift extends it, Cmd or Ctrl moves focus alone, Space toggles a row and Cmd or Ctrl A selects them all. Typing a name jumps to the next row whose title starts with it. The head checkbox shows a dash while only some rows are selected. */
export const Selection: Story = {
  render: () => (
    <div className="specimen-well specimen-well-fluid">
      <SelectableFiles />
    </div>
  ),
  parameters: { controls: { disable: true } },
};

const FRAMED = Array.from({ length: 20 }, (_, i) => ({
  name: `report-${String(i + 1).padStart(2, '0')}.pdf`,
  size: `${(i * 37) % 900} KB`,
  updated: `${i + 1}h ago`,
}));

function FramedFiles() {
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set(['report-02.pdf']));
  return (
    <div className="specimen-scroll">
      <Table
        aria-label="Reports"
        density="compact"
        selection={{
          rows: FRAMED.map((file) => file.name),
          selected,
          onSelectedChange: setSelected,
          frame: true,
        }}
      >
        <thead>
          <tr>
            <TableSelectAll label="Select all reports" />
            <TableCell header width="fill">
              Name
            </TableCell>
            <TableCell header align="end" width="sm">
              Size
            </TableCell>
            <TableCell header align="end" width="sm">
              Updated
            </TableCell>
          </tr>
        </thead>
        <tbody>
          {FRAMED.map((file) => (
            <TableRow key={file.name} value={file.name}>
              <TableSelectCell label={`Select ${file.name}`} />
              <TableCell>
                <TableTitle>{file.name}</TableTitle>
              </TableCell>
              <TableCell kind="muted" align="end">
                {file.size}
              </TableCell>
              <TableCell kind="muted" align="end">
                {file.updated}
              </TableCell>
            </TableRow>
          ))}
        </tbody>
      </Table>
    </div>
  );
}

/** A table with selection and frame, in a scroll area 320px tall. Drag the mouse from a row or from blank space and a frame selects every row it spans, as it moves. Shift adds to the selection, Cmd or Ctrl toggles against it, and Escape puts it back. Near the top or bottom edge the area scrolls and the frame grows. A plain drag from a selected row draws no frame, and a click on blank space clears the selection. */
export const FrameSelection: Story = {
  render: () => <FramedFiles />,
  parameters: { controls: { disable: true } },
};

/** The frame held mid-drag, from the third row to the sixth, for its look over the rows it selects. */
export const FrameSelectionDragging: Story = {
  render: () => <FramedFiles />,
  parameters: { controls: { disable: true } },
  play: ({ canvasElement }) => {
    const sizes = canvasElement.querySelectorAll('tbody tr td:nth-child(3)');
    if (sizes[2] && sizes[5]) holdFrame(sizes[2], sizes[5]);
  },
};

const MOVABLE = [
  { name: 'Research', folder: true },
  { name: 'Interviews', folder: true },
  { name: 'Roadmap.pdf', folder: false },
  { name: 'Pricing.xlsx', folder: false },
  { name: 'Launch notes.md', folder: false },
];
const CARRIED = 'application/x-names';

function MovableFiles() {
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set(['Roadmap.pdf']));
  const [moved, setMoved] = useState('Nothing moved yet.');
  return (
    <div className="specimen-well specimen-well-fluid">
      <Table
        aria-label="Files"
        density="compact"
        selection={{
          rows: MOVABLE.map((file) => file.name),
          selected,
          onSelectedChange: setSelected,
          frame: true,
          drag: { data: (values) => ({ [CARRIED]: JSON.stringify([...values]) }) },
          drop: {
            accepts: (value, types) =>
              MOVABLE.some((file) => file.name === value && file.folder) && types.includes(CARRIED),
            onDrop: (value, data) =>
              setMoved(`Moved ${JSON.parse(data.getData(CARRIED)).join(', ')} to ${value}.`),
          },
        }}
      >
        <thead>
          <tr>
            <TableSelectAll label="Select all files" />
            <TableCell header width="fill">
              Name
            </TableCell>
          </tr>
        </thead>
        <tbody>
          {MOVABLE.map((file) => (
            <TableRow key={file.name} value={file.name}>
              <TableSelectCell label={`Select ${file.name}`} />
              <TableCell>
                <TableTitle>{file.name}</TableTitle>
              </TableCell>
            </TableRow>
          ))}
        </tbody>
      </Table>
      <Text tone="muted" size="small" role="status">
        {moved}
      </Text>
    </div>
  );
}

/** A table with selection, frame, drag and drop. Press on a selected row and move to drag the whole selection, or press on the title or lead of an unselected row to select it and drag it. The folder rows take what is dragged and show the focus ring and the selected fill while it is over them. Dragged rows dim, and the drag image is one chip with the name, or the count. A press on the checkbox or the row menu starts no drag, and a press elsewhere on an unselected row still draws the frame. */
export const DragToFolder: Story = {
  render: () => <MovableFiles />,
  parameters: { controls: { disable: true } },
};

/** A line cell that starts at the row's left edge on a phone, under the lead cell, below the same note starting at the title. Below 640px wide only. */
export const PhoneLineFromRowStart: Story = {
  render: () => (
    <div className="specimen-well specimen-well-fluid">
      <LineFromRowStart />
    </div>
  ),
  parameters: { controls: { disable: true } },
};

/** An end meta cell on a phone, placed before the other meta cells in one row and after them in the next: the dot sits only between meta cells that show on the line. Below 640px wide only. */
export const PhoneMetaWithEndCell: Story = {
  render: () => (
    <div className="specimen-well specimen-well-fluid">
      <MetaEndBuilds />
    </div>
  ),
  parameters: { controls: { disable: true } },
};

/** The row menu with rowActions hover, the default, which shows it on hover and focus, and with always, which shows it at rest. */
export const RowMenuAtRest: Story = {
  render: () => (
    <div className="specimen-well">
      <RowMenus />
    </div>
  ),
  parameters: { controls: { disable: true } },
};

/** Row headers: a key column whose cells head their rows, in a lined compact table and a default one, then the same keys as the titles of a phone list under a group head. */
export const RowHeaders: Story = {
  render: () => (
    <div className="specimen-well">
      <SettingsWithRowHeaders />
      <SettingsListWithRowHeaders />
    </div>
  ),
  parameters: { controls: { disable: true } },
};

type TreeNode = {
  name: string;
  level: number;
  kind: 'folder' | 'file' | 'artifact';
  size: string;
  updated: string;
};

/** The rows of a tree table in the order they show: a folder's children follow it while it is open. */
const TREE_ROWS: TreeNode[] = [
  { name: 'Reports', level: 1, kind: 'folder', size: '—', updated: '2h ago' },
  { name: '2026', level: 2, kind: 'folder', size: '—', updated: '2h ago' },
  { name: 'budget.xlsx', level: 3, kind: 'file', size: '212 KB', updated: '2h ago' },
  { name: 'forecast.pdf', level: 3, kind: 'file', size: '1.4 MB', updated: '1d ago' },
  { name: 'Archive', level: 2, kind: 'folder', size: '—', updated: '3w ago' },
  { name: 'roadmap.md', level: 1, kind: 'file', size: '8 KB', updated: '4d ago' },
  { name: 'Site', level: 1, kind: 'artifact', size: '3 files', updated: '5d ago' },
];

/** rich is the Tree rows story: a phone list, a selected row and a Loading… line. Without it the table is the plain one that sits in AllVariants beside its HTML fixture. */
function TreeFiles({ rich = true }: { rich?: boolean }) {
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set(['Reports', '2026']));
  const [selected, setSelected] = useState<ReadonlySet<string>>(
    new Set(rich ? ['forecast.pdf'] : []),
  );
  let closedAt: number | undefined;
  const shown = TREE_ROWS.filter((row) => {
    if (!rich && row.kind === 'artifact') return false;
    if (closedAt !== undefined && row.level > closedAt) return false;
    closedAt = row.kind === 'folder' && !open.has(row.name) ? row.level : undefined;
    return true;
  });
  const change = (name: string, next: boolean) =>
    setOpen((now) => {
      const draft = new Set(now);
      if (next) draft.add(name);
      else draft.delete(name);
      return draft;
    });
  return (
    <Table
      tree
      aria-label="Project files"
      density="compact"
      phone={rich ? 'list' : undefined}
      selection={{ rows: shown.map((row) => row.name), selected, onSelectedChange: setSelected }}
    >
      <thead>
        <tr>
          <TableSelectAll label="Select all files" />
          <TableCell header width="fill">
            Name
          </TableCell>
          <TableCell header align="end" width="sm">
            Size
          </TableCell>
          <TableCell header align="end" width="sm">
            Updated
          </TableCell>
        </tr>
      </thead>
      <tbody>
        {shown.map((row) => (
          <Fragment key={row.name}>
            <TableRow
              value={row.name}
              level={row.level}
              open={row.kind === 'folder' ? open.has(row.name) : undefined}
              onOpenChange={(next) => change(row.name, next)}
            >
              <TableSelectCell label={`Select ${row.name}`} />
              <TableCell>
                <TableTitle
                  lead={
                    row.kind === 'artifact' ? (
                      <Thumb alt="" fallback={<Icon name="file-text" />} />
                    ) : (
                      <Icon
                        name={
                          row.kind === 'folder'
                            ? open.has(row.name)
                              ? 'folder-open'
                              : 'folder'
                            : 'file-text'
                        }
                      />
                    )
                  }
                >
                  {row.name}
                </TableTitle>
              </TableCell>
              <TableCell kind="muted" align="end">
                {row.size}
              </TableCell>
              <TableCell kind="muted" align="end">
                {row.updated}
              </TableCell>
            </TableRow>
            {rich && row.name === 'Archive' && (
              <TableRow detail level={2}>
                <TableCell kind="select" />
                <TableCell colSpan={3}>Loading…</TableCell>
              </TableRow>
            )}
          </Fragment>
        ))}
      </tbody>
    </Table>
  );
}

/** A tree table, the treegrid of a folder list: a row's Name area is the indent of its level, a 16px disclosure slot, the lead and the title, so the select column and the others stay put. The lead is one box as wide as a micro Thumb, so a glyph and a Thumb start names at one x (Site, an artifact, beside the folders and files). Three levels, an open folder with children, a closed one and a leaf. A Loading… detail row at level 2 sits under Archive. Right and Left open, close and climb. */
export const TreeRows: Story = {
  render: () => (
    <div className="specimen-well specimen-well-fluid">
      <TreeFiles />
    </div>
  ),
  parameters: { controls: { disable: true } },
};

/** Detail rows: a build with its log shown and one with its log hidden, in a table with lined rows. */
export const DetailRows: Story = {
  render: () => (
    <div className="specimen-well">
      <DetailBuilds />
    </div>
  ),
  parameters: { controls: { disable: true } },
};

/** List rows on a phone, in a well as wide as the screen: labels below the title as before, then on the title's line with a short title and with a long one that ends in an ellipsis while its label stays whole, then rows led by a status glyph and by a micro Thumb, then rows with line cells under the meta line. Below 640px wide only. */
export const PhoneRows: Story = {
  render: () => (
    <div className="specimen-well specimen-well-fluid">
      <InlineLabelFiles />
      <LeadFiles />
      <LineBuilds />
    </div>
  ),
  parameters: { controls: { disable: true } },
};

import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import '../../storybook/specimen.css';
import { Avatar } from '../Avatar';
import { Checkbox } from '../Checkbox';
import { Button } from '../Button';
import { IconButton } from '../IconButton';
import { Meter } from '../Meter';
import { Priority, type PriorityLevel } from '../Priority';
import { SaveBar } from '../SaveBar';
import { Status, type StatusTone } from '../Status';
import { Tag, type TagHue } from '../Tag';
import { VisuallyHidden } from '../VisuallyHidden';
import { Table, TableCell, TableRow } from './Table';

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
    children: { control: false },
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

/** A table with every column width and a truncating cell in each, then heads, id, numeric and muted columns, then one row per state: rest, hover, pressed, focus, selected, disabled, then a selectable table with the select, mark and actions columns, one row selected, a select-all that shows a dash, and the selection bar. Only a row marked interactive fills on hover and press, so the static rows stay flat while forced to hover. */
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
              Nightly regression across all supported browsers, locales and screen sizes, then a
              long second sentence that no column can fit
            </TableCell>
          </TableRow>
        </tbody>
      </Table>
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

import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import '../../storybook/specimen.css';
import { IconButton } from '../IconButton';
import { List, ListItem } from '../List';
import { Priority, type PriorityLevel } from '../Priority';
import { Table, TableCell, TableRow } from '../Table';
import { GroupHeader } from './GroupHeader';

const meta = {
  title: 'Base Components/Data Display/GroupHeader',
  component: GroupHeader,
  args: { name: 'In progress', count: 2, glyph: 'circle-dot', expanded: true, controls: 'rows' },
  argTypes: {
    name: { control: 'text', description: 'Group name.' },
    count: { control: 'number' },
    note: { control: 'text', description: 'Muted text after the name and count.' },
    glyph: { control: false },
    actions: { control: false },
    surface: { control: 'inline-radio', options: ['band', 'plain'] },
    collapsible: { control: 'boolean' },
    expanded: { control: 'boolean' },
    onExpandedChange: { control: false },
    as: { control: 'inline-radio', options: ['div', 'row'] },
    sticky: { control: 'boolean' },
    toggleProps: { control: false },
  },
} satisfies Meta<typeof GroupHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with every prop via controls. */
export const Default: Story = {};

type GroupKey = 'progress' | 'failed' | 'queued' | 'passed' | 'canceled';

const ROWS: readonly { id: string; run: string; name: string; level: PriorityLevel }[] = [
  { id: 'gh-run-1496', run: '#1496', name: 'Checkout flow regression', level: 'high' },
  { id: 'gh-run-1497', run: '#1497', name: 'Refund webhooks', level: 'medium' },
  { id: 'gh-run-1495', run: '#1495', name: 'Ledger contract tests', level: 'low' },
  { id: 'gh-run-1498', run: '#1498', name: 'Payments nightly', level: 'none' },
];

function RunRow({ row, hidden }: { row: (typeof ROWS)[number]; hidden: boolean }) {
  return (
    <TableRow id={row.id} hidden={hidden}>
      <TableCell kind="id">{row.run}</TableCell>
      <TableCell>{row.name}</TableCell>
      <TableCell>
        <Priority level={row.level} />
      </TableCell>
    </TableRow>
  );
}

function Groups() {
  const [open, setOpen] = useState<Record<GroupKey, boolean>>({
    progress: true,
    failed: true,
    queued: false,
    passed: true,
    canceled: false,
  });
  const on = (key: GroupKey) => (expanded: boolean) =>
    setOpen((now) => ({ ...now, [key]: expanded }));
  const [first, second, third, fourth] = ROWS;
  return (
    <div className="specimen-list">
      <Table aria-label="Runs by status">
        <thead>
          <TableRow>
            <TableCell header>Run</TableCell>
            <TableCell header>Name</TableCell>
            <TableCell header>Priority</TableCell>
          </TableRow>
        </thead>
        <tbody>
          <GroupHeader
            as="row"
            colSpan={3}
            name="In progress"
            count={2}
            glyph="circle-dot"
            actions={<IconButton icon="plus" label="Add run to In progress" size="sm" />}
            expanded={open.progress}
            onExpandedChange={on('progress')}
            controls={`${first!.id} ${second!.id}`}
          />
          <RunRow row={first!} hidden={!open.progress} />
          <RunRow row={second!} hidden={!open.progress} />
        </tbody>
        <tbody>
          <GroupHeader
            as="row"
            colSpan={3}
            name="Failed"
            count={1}
            glyph="circle-x"
            expanded={open.failed}
            onExpandedChange={on('failed')}
            controls={third!.id}
            toggleProps={{ 'data-state': 'hover' }}
          />
          <RunRow row={third!} hidden={!open.failed} />
        </tbody>
        <tbody>
          <GroupHeader
            as="row"
            colSpan={3}
            name="Queued"
            count={1}
            glyph="circle-dashed"
            expanded={open.queued}
            onExpandedChange={on('queued')}
            controls={fourth!.id}
            toggleProps={{ 'data-state': 'pressed' }}
          />
          <RunRow row={fourth!} hidden={!open.queued} />
        </tbody>
      </Table>
      <GroupHeader
        name="Passed"
        count={2}
        glyph="circle-check"
        expanded={open.passed}
        onExpandedChange={on('passed')}
        controls="gh-list-passed"
        toggleProps={{ 'data-state': 'focus' }}
      />
      <List id="gh-list-passed" aria-label="Passed runs" hidden={!open.passed}>
        <ListItem title="Visual diff on checkout" meta="09:12" />
        <ListItem title="Lint and format" meta="08:47" />
      </List>
      <GroupHeader
        name="Canceled"
        count={1}
        glyph="circle-dashed"
        expanded={open.canceled}
        onExpandedChange={on('canceled')}
        controls="gh-list-canceled"
      />
      <List id="gh-list-canceled" aria-label="Canceled runs" hidden={!open.canceled}>
        <ListItem title="Stale preview deploy" meta="Sun" />
      </List>
      <GroupHeader
        name="Archived"
        count={1}
        glyph="circle-check"
        collapsible={false}
        note="Kept for 30 days"
      />
      <List aria-label="Archived runs">
        <ListItem title="Nightly regression" meta="Mon" />
      </List>
    </div>
  );
}

/** A table row group header in a tbody and a list group header, each expanded and collapsed, with the toggle at rest, hover, pressed and focus. The toggle hides the group's rows. Then a head with no toggle and a note. */
export const AllVariants: Story = {
  render: () => <Groups />,
  parameters: {
    controls: { disable: true },
    pseudo: {
      hover: '[data-state="hover"]',
      active: '[data-state="pressed"]',
      focusVisible: '[data-state="focus"]',
    },
  },
};

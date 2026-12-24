import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { Avatar } from '../Avatar';
import { Text } from '../Text';
import { Timeline, TimelineItem } from './Timeline';

const meta = {
  title: 'Base Components/Data Display/Timeline',
  component: Timeline,
  args: { density: 'default', timePlacement: 'end', 'aria-label': 'Run events' },
  argTypes: {
    density: { control: 'inline-radio', options: ['default', 'compact'] },
    timePlacement: { control: 'inline-radio', options: ['end', 'start'] },
    'aria-label': { control: 'text', description: 'Accessible name of the list.' },
    children: { control: false, description: 'The TimelineItem events, oldest first.' },
  },
} satisfies Meta<typeof Timeline>;

export default meta;
type Story = StoryObj<typeof meta>;

function Events({ density, label }: { density: 'default' | 'compact'; label: string }) {
  return (
    <Timeline density={density} aria-label={label}>
      <TimelineItem
        avatar={<Avatar name="Sam Kade" size="sm" />}
        time="12m ago"
        dateTime="2026-12-12T08:09:00Z"
      >
        <Text weight="strong">Sam Kade</Text> started this run on main
      </TimelineItem>
      <TimelineItem glyph="status-bad" tone="bad" time="9m ago" dateTime="2026-12-12T08:12:00Z">
        <Text weight="strong">Contract tests</Text> failed on the first attempt
      </TimelineItem>
      <TimelineItem glyph="rotate-ccw" time="8m ago" dateTime="2026-12-12T08:13:00Z">
        Review agent retried the step twice
      </TimelineItem>
      <TimelineItem glyph="status-run" tone="info" time="3m ago" dateTime="2026-12-12T08:18:00Z">
        <Text weight="strong">Browser tests</Text> started on 4 shards
      </TimelineItem>
    </Timeline>
  );
}

function Ledger() {
  return (
    <Timeline timePlacement="start" aria-label="Run ledger">
      <TimelineItem glyph="status-ok" tone="ok" time="17:28" dateTime="2026-12-12T17:28:00Z">
        <Text weight="strong">Lint and format</Text> passed
      </TimelineItem>
      <TimelineItem glyph="rotate-ccw" time="17:30:12" dateTime="2026-12-12T17:30:12Z">
        Review agent retried the step
      </TimelineItem>
      <TimelineItem glyph="status-run" tone="info" time="now" live>
        <Text weight="strong">Browser tests</Text> running on 4 shards
      </TimelineItem>
    </Timeline>
  );
}

function PlainLedger() {
  return (
    <Timeline timePlacement="start" density="compact" aria-label="Plain ledger">
      <TimelineItem time="17:20" dateTime="2026-12-12T17:20:00Z">
        Ken started the task from a prompt.
      </TimelineItem>
      <TimelineItem time="17:21" dateTime="2026-12-12T17:21:00Z" end={<a href="#log">Log</a>}>
        Setup ran make setup in 23s.
      </TimelineItem>
      <TimelineItem time="17:26" dateTime="2026-12-12T17:26:00Z">
        Pushed the branch refund-tests.
      </TimelineItem>
    </Timeline>
  );
}

/** Play with every prop via controls. */
export const Default: Story = {
  render: (args) => (
    <div className="specimen-timeline">
      <Timeline {...args}>
        <TimelineItem glyph="status-ok" tone="ok" time="2m ago">
          <Text weight="strong">Lint and format</Text> passed
        </TimelineItem>
        <TimelineItem glyph="status-run" tone="info" time="now">
          <Text weight="strong">Unit tests</Text> started
        </TimelineItem>
      </Timeline>
    </div>
  ),
};

/** The default and the compact density, each with an avatar, glyphs in the neutral, bad and info hues, and times at the end. Then a ledger, with its times in a gutter before the marks and a live last row. Last, a compact ledger of plain events with no marks: a gutter, one hairline rule and text, with a small link in the end slot. */
export const AllVariants: Story = {
  render: () => (
    <div className="specimen-timeline">
      <Events density="default" label="Run events, default" />
      <Events density="compact" label="Run events, compact" />
      <Ledger />
      <PlainLedger />
    </div>
  ),
  parameters: { controls: { disable: true } },
};

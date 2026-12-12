import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { Avatar } from '../Avatar';
import { Text } from '../Text';
import { Timeline, TimelineItem } from './Timeline';

const meta = {
  title: 'Base Components/Data Display/Timeline',
  component: Timeline,
  args: { density: 'default', 'aria-label': 'Run events' },
  argTypes: {
    density: { control: 'inline-radio', options: ['default', 'compact'] },
    children: { control: false },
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

/** The default and the compact density, each with an avatar, glyphs in the neutral, bad and info hues, and times at the end. */
export const AllVariants: Story = {
  render: () => (
    <div className="specimen-timeline">
      <Events density="default" label="Run events, default" />
      <Events density="compact" label="Run events, compact" />
    </div>
  ),
  parameters: { controls: { disable: true } },
};

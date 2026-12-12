import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { Panel } from '../Panel';
import { Stat } from './Stat';

const meta = {
  title: 'Base Components/Data Display/Stat',
  component: Stat,
  args: {
    label: 'Runs started',
    value: '1,284',
    unit: 'runs',
    delta: { text: '12%', direction: 'up', tone: 'good' },
    sheet: true,
  },
  argTypes: {
    label: { control: 'text' },
    value: { control: 'text' },
    unit: { control: 'text' },
    delta: { control: 'object' },
    sheet: { control: 'boolean' },
  },
} satisfies Meta<typeof Stat>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with every prop via controls. */
export const Default: Story = {};

/** The label and value alone, with a unit, with each delta tone, on its own sheet and bare inside a panel. A stat has no hover or focus state. */
export const AllVariants: Story = {
  render: () => (
    <div className="specimen-stats">
      <Stat label="Comments written" value="231" />
      <Stat label="People who started one" value="22" unit="people" />
      <Stat
        label="Runs started"
        value="1,284"
        unit="runs"
        delta={{ text: '12%', direction: 'up', tone: 'good' }}
      />
      <Stat
        label="Failure rate"
        value="14"
        unit="%"
        delta={{ text: '3 pts', direction: 'up', tone: 'bad' }}
      />
      <Stat
        label="Median duration"
        value="4m 03s"
        delta={{ text: '18s', direction: 'down', tone: 'good' }}
      />
      <Stat label="Open comments" value="48" delta={{ text: '2', direction: 'down' }} />
      <Stat sheet label="Runs started" value="1,284" unit="runs" />
      <Stat
        sheet
        label="Failure rate"
        value="14"
        unit="%"
        delta={{ text: '3 pts', direction: 'down', tone: 'good' }}
      />
      <Panel title="Usage" variant="well">
        <Stat label="People who started one" value="22" unit="people" />
      </Panel>
    </div>
  ),
  parameters: { controls: { disable: true } },
};

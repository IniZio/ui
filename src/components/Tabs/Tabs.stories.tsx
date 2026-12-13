import type { Meta, StoryObj } from '@storybook/react-vite';
import { useArgs } from 'storybook/preview-api';
import '../../storybook/specimen.css';
import { Tabs, TabsList, TabsPanel, TabsTab, type TabsProps } from './Tabs';

const meta = {
  title: 'Base Components/Navigation/Tabs',
  component: Tabs,
  args: { value: 'overview' },
  argTypes: {
    value: { control: 'inline-radio', options: ['overview', 'logs', 'settings'] },
    variant: { control: 'inline-radio', options: ['underline', 'segmented'] },
    defaultValue: { control: false },
    onValueChange: { control: false },
  },
} satisfies Meta<typeof Tabs>;

export default meta;
type Story = StoryObj<typeof meta>;

function TabsFromArgs(args: TabsProps) {
  const [, updateArgs] = useArgs();
  return (
    <Tabs {...args} onValueChange={(value) => updateArgs({ value })}>
      <TabsList label="Run details">
        <TabsTab value="overview">Overview</TabsTab>
        <TabsTab value="logs">Logs</TabsTab>
        <TabsTab value="settings">Settings</TabsTab>
      </TabsList>
      <TabsPanel value="overview">Runner linux-x64. Started 2 min ago.</TabsPanel>
      <TabsPanel value="logs">3 lines, no errors.</TabsPanel>
      <TabsPanel value="settings">Retries: 2. Timeout: 10 min.</TabsPanel>
    </Tabs>
  );
}

/** Play with the selected tab via controls. Clicking a tab updates the control. */
export const Default: Story = { render: TabsFromArgs };

const STATES = [
  { value: 'selected', label: 'Selected' },
  { value: 'rest', label: 'Rest' },
  { value: 'hover', label: 'Hover' },
  { value: 'pressed', label: 'Pressed' },
  { value: 'focus', label: 'Focus' },
  { value: 'disabled', label: 'Disabled' },
] as const;

const SEGMENTS = [
  { value: 'day', label: 'Day', state: 'selected' },
  { value: 'week', label: 'Week', state: 'rest' },
  { value: 'month', label: 'Month', state: 'hover' },
  { value: 'quarter', label: 'Quarter', state: 'pressed' },
  { value: 'year', label: 'Year', state: 'focus' },
  { value: 'all', label: 'All time', state: 'disabled' },
] as const;

const LAYOUTS = [
  { value: 'list', label: 'List' },
  { value: 'board', label: 'Board' },
] as const;

const VIEWS = [
  { value: 'all', label: 'All', count: 30 },
  { value: 'running', label: 'Running', count: 4 },
  { value: 'failed', label: 'Failed', count: 2 },
  { value: 'mine', label: 'Mine', count: 7 },
] as const;

/** One tab in each state: selected, rest, hover, pressed, focus and disabled, as underline tabs and as a segmented control. A third and a fourth group put a count beside each label. The last group fills the width of its container. The gates drive the keys of the first. */
export const AllVariants: Story = {
  args: { defaultValue: 'selected', value: undefined },
  render: (args) => (
    <div className="specimen-tabs">
      <Tabs {...args}>
        <TabsList label="Tab states">
          {STATES.map(({ value, label }) => (
            <TabsTab key={value} value={value} disabled={value === 'disabled'} data-state={value}>
              {label}
            </TabsTab>
          ))}
        </TabsList>
        {STATES.map(({ value, label }) => (
          <TabsPanel key={value} value={value}>
            {label} panel
          </TabsPanel>
        ))}
      </Tabs>
      <Tabs defaultValue="day" variant="segmented">
        <TabsList label="Period">
          {SEGMENTS.map(({ value, label, state }) => (
            <TabsTab key={value} value={value} disabled={state === 'disabled'} data-state={state}>
              {label}
            </TabsTab>
          ))}
        </TabsList>
        {SEGMENTS.map(({ value, label }) => (
          <TabsPanel key={value} value={value}>
            {label} panel
          </TabsPanel>
        ))}
      </Tabs>
      <Tabs defaultValue="list" variant="segmented" fill>
        <TabsList label="Layout">
          {LAYOUTS.map(({ value, label }) => (
            <TabsTab key={value} value={value}>
              {label}
            </TabsTab>
          ))}
        </TabsList>
        {LAYOUTS.map(({ value, label }) => (
          <TabsPanel key={value} value={value}>
            {label} layout
          </TabsPanel>
        ))}
      </Tabs>
      {(['underline', 'segmented'] as const).map((variant) => (
        <Tabs key={variant} defaultValue="all" variant={variant}>
          <TabsList label={'Run views, ' + variant}>
            {VIEWS.map(({ value, label, count }) => (
              <TabsTab key={value} value={value} count={count}>
                {label}
              </TabsTab>
            ))}
          </TabsList>
          {VIEWS.map(({ value, label }) => (
            <TabsPanel key={value} value={value}>
              {label} runs
            </TabsPanel>
          ))}
        </Tabs>
      ))}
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

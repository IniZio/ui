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

/** One tab in each state: selected, rest, hover, pressed, focus and disabled. The gates drive its keys. */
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

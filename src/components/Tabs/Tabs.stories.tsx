import type { Meta, StoryObj } from '@storybook/react-vite';
import { useArgs } from 'storybook/preview-api';
import '../../storybook/specimen.css';
import { Tabs, TabsList, TabsPanel, TabsTab, type TabsProps } from './Tabs';

const SIZES_SM = [
  { value: 'a', label: 'Small' },
  { value: 'b', label: 'Medium' },
  { value: 'c', label: 'Large' },
];
const SIZES_XS = [
  { value: 'a', label: 'S' },
  { value: 'b', label: 'M' },
  { value: 'c', label: 'L' },
];

const meta = {
  title: 'Base Components/Navigation/Tabs',
  component: Tabs,
  args: { value: 'overview' },
  argTypes: {
    value: { control: 'inline-radio', options: ['overview', 'logs', 'settings'] },
    variant: { control: 'inline-radio', options: ['underline', 'segmented'] },
    size: { control: 'inline-radio', options: ['md', 'sm', 'xs'] },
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

function SegmentedRadioForm() {
  return (
    <div className="os-tabs" data-variant="segmented" role="radiogroup" aria-label="Start from">
      <div className="os-tabs-list">
        {STARTS.map(({ value, label }) => (
          <label key={value} className="os-tabs-tab">
            <input type="radio" name="starts" value={value} defaultChecked={value === 'hand'} />
            {label}
          </label>
        ))}
      </div>
    </div>
  );
}

/** A form's segmented well, written as plain elements: a label with a radio inside for each segment, no script. A click or an arrow key moves the checked radio, and the thumb follows it. */
export const SegmentedRadios: Story = {
  render: () => (
    <div className="specimen-tabs">
      <SegmentedRadioForm />
    </div>
  ),
};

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

const THEMES = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'System' },
] as const;

const LINKS = [
  { href: '#runs', label: 'Runs' },
  { href: '#versions', label: 'Versions' },
  { href: '#settings', label: 'Settings' },
] as const;

const LINK_NAVS = [
  { variant: 'underline', label: 'Run sections, links' },
  { variant: 'segmented', label: 'Run sections, segmented links' },
] as const;

const STARTS = [
  { value: 'hand', label: 'By hand' },
  { value: 'saved', label: 'From a saved task' },
  { value: 'schedule', label: 'On a schedule' },
] as const;

const INBOX = [
  { value: 'all', label: 'All', count: 12 },
  { value: 'needs', label: 'Needs you', count: 4 },
  { value: 'mentions', label: 'Mentions', count: 3 },
  { value: 'failures', label: 'Failures', count: 2 },
] as const;

const VIEWS = [
  { value: 'all', label: 'All', count: 30 },
  { value: 'running', label: 'Running', count: 4 },
  { value: 'failed', label: 'Failed', count: 2 },
  { value: 'mine', label: 'Mine', count: 7 },
] as const;

/** One tab in each state: selected, rest, hover, pressed, focus and disabled, as underline tabs and as a segmented control. The Layout group fills the width of its container. Theme fills it below 640px wide only, as a Theme control does on a phone. Inbox views is wider than a phone, so it scrolls sideways there. The next two groups put a count beside each label. Row size is the segmented control at its small and extra small sizes. The last two groups are tabs written as links, as a server-rendered page writes them: a `nav` of `a` tabs where `aria-current="page"` marks the current one, with no script and no CSS of the page's own. The last group is a form's segmented well written as radios in labels, also with no script. The gates drive the keys of the first. */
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
      <Tabs defaultValue="system" variant="segmented" fill="narrow">
        <TabsList label="Theme">
          {THEMES.map(({ value, label }) => (
            <TabsTab key={value} value={value}>
              {label}
            </TabsTab>
          ))}
        </TabsList>
        {THEMES.map(({ value, label }) => (
          <TabsPanel key={value} value={value}>
            {label} theme
          </TabsPanel>
        ))}
      </Tabs>
      <Tabs defaultValue="all" variant="segmented">
        <TabsList label="Inbox views">
          {INBOX.map(({ value, label, count }) => (
            <TabsTab key={value} value={value} count={count}>
              {label}
            </TabsTab>
          ))}
        </TabsList>
        {INBOX.map(({ value, label }) => (
          <TabsPanel key={value} value={value}>
            {label} inbox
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
      <Tabs defaultValue="b" variant="segmented" size="sm">
        <TabsList label="Row size, small">
          {SIZES_SM.map(({ value, label }) => (
            <TabsTab key={value} value={value}>
              {label}
            </TabsTab>
          ))}
        </TabsList>
        {SIZES_SM.map(({ value, label }) => (
          <TabsPanel key={value} value={value}>
            {label} small
          </TabsPanel>
        ))}
      </Tabs>
      <Tabs defaultValue="b" variant="segmented" size="xs">
        <TabsList label="Row size, extra small">
          {SIZES_XS.map(({ value, label }) => (
            <TabsTab key={value} value={value}>
              {label}
            </TabsTab>
          ))}
        </TabsList>
        {SIZES_XS.map(({ value, label }) => (
          <TabsPanel key={value} value={value}>
            {label} extra small
          </TabsPanel>
        ))}
      </Tabs>
      {LINK_NAVS.map(({ variant, label }) => (
        <nav key={variant} className="os-tabs" data-variant={variant} aria-label={label}>
          <div className="os-tabs-list">
            {LINKS.map(({ href, label }) => (
              <a
                key={href}
                className="os-tabs-tab"
                href={href}
                aria-current={href === '#runs' ? 'page' : undefined}
              >
                {label}
              </a>
            ))}
          </div>
        </nav>
      ))}
      <SegmentedRadioForm />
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

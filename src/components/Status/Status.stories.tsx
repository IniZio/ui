import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { Status } from './Status';

const TONES = [
  ['ok', 'Passed'],
  ['bad', 'Failed'],
  ['run', 'Running'],
  ['warn', 'Needs review'],
  ['wait', 'Waiting'],
  ['info', 'Queued'],
  ['neutral', 'Cancelled'],
] as const;

const meta = {
  title: 'Base Components/Data Display/Status',
  component: Status,
  args: { children: 'Passed', tone: 'ok' },
  argTypes: {
    children: { description: 'Status text, shown in the text colour.' },
    tone: { control: 'inline-radio', options: TONES.map(([tone]) => tone) },
  },
} satisfies Meta<typeof Status>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with every prop via controls. */
export const Default: Story = {};

/** Every tone at rest and on a selected row, where glyph and text turn on-selected. No interactive states. */
export const AllVariants: Story = {
  render: (args) => (
    <div className="specimen-grid" data-columns="3">
      <span />
      <span>rest</span>
      <span>on selected row</span>
      {TONES.flatMap(([tone, label]) => [
        <span key={tone}>{tone}</span>,
        <span key={`${tone}-rest`} className="specimen-cell">
          <Status {...args} tone={tone}>
            {label}
          </Status>
        </span>,
        <span key={`${tone}-selected`} className="specimen-cell specimen-selected" data-selected>
          <Status {...args} tone={tone}>
            {label}
          </Status>
        </span>,
      ])}
    </div>
  ),
  parameters: { controls: { disable: true } },
};

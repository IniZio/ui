import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { StatusDot, type StatusDotTone } from './StatusDot';

const TONES: readonly StatusDotTone[] = ['neutral', 'ok', 'bad', 'warn', 'info', 'run', 'unread'];

const meta = {
  title: 'Base Components/Data Display/StatusDot',
  component: StatusDot,
  args: { tone: 'ok', label: 'Passed' },
  argTypes: {
    tone: { control: 'inline-radio', options: TONES },
    label: {
      control: 'text',
      description: 'Accessible name. Leave it out when text beside the dot says it.',
    },
  },
} satisfies Meta<typeof StatusDot>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with every prop via controls. */
export const Default: Story = {};

/** Every tone with an accessible name, then the same dots beside text that names them, so they are hidden from assistive technology. */
export const AllVariants: Story = {
  render: () => (
    <div className="specimen-grid" data-cols="3">
      {TONES.flatMap((tone) => [
        <span key={`${tone}-name`}>{tone}</span>,
        <StatusDot key={`${tone}-labelled`} tone={tone} label={`State: ${tone}`} />,
        <span key={`${tone}-text`} className="specimen-cell">
          <StatusDot tone={tone} />
          {tone}
        </span>,
      ])}
    </div>
  ),
  parameters: { controls: { disable: true } },
};

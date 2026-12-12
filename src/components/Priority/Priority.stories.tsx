import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { Priority, type PriorityLevel } from './Priority';

const LEVELS: readonly PriorityLevel[] = ['none', 'low', 'medium', 'high'];

const meta = {
  title: 'Base Components/Data Display/Priority',
  component: Priority,
  args: { level: 'medium', showLabel: false },
  argTypes: {
    level: { control: 'inline-radio', options: LEVELS },
    showLabel: { control: 'boolean' },
  },
} satisfies Meta<typeof Priority>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with every prop via controls. */
export const Default: Story = {};

/** Each level as bars alone and with its label. The mark is static, so it has no interactive states. */
export const AllVariants: Story = {
  render: () => (
    <div className="specimen-grid" data-columns="3">
      <span />
      <span>bars</span>
      <span>with text</span>
      {LEVELS.flatMap((level) => [
        <span key={`${level}-name`}>{level}</span>,
        <span key={`${level}-bars`} className="specimen-cell">
          <Priority level={level} />
        </span>,
        <span key={`${level}-text`} className="specimen-cell">
          <Priority level={level} showLabel />
        </span>,
      ])}
    </div>
  ),
  parameters: { controls: { disable: true } },
};

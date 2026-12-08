import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { Skeleton } from './Skeleton';

const VARIANTS = ['text', 'control', 'circle'] as const;
const SIZES = ['sm', 'md', 'lg'] as const;
const LENGTHS = ['full', 'long', 'short'] as const;

const meta = {
  title: 'Base Components/Feedback/Skeleton',
  component: Skeleton,
  args: { variant: 'text', size: 'md', length: 'full' },
  argTypes: {
    variant: { control: 'inline-radio', options: VARIANTS },
    size: { control: 'inline-radio', options: SIZES },
    length: { control: 'inline-radio', options: LENGTHS },
  },
} satisfies Meta<typeof Skeleton>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with every prop via controls. */
export const Default: Story = {
  decorators: [
    (Story) => (
      <div className="specimen-frame">
        <Story />
      </div>
    ),
  ],
};

/** Text at three lengths, a control, and circles at each Avatar size. No interactive states. */
export const AllVariants: Story = {
  render: () => (
    <div className="specimen-grid">
      <span />
      <span>text</span>
      <span>control</span>
      <span>circle</span>
      <span />
      <span />
      <span>lengths</span>
      <div className="specimen-cell specimen-frame">
        {LENGTHS.map((length) => (
          <Skeleton key={length} variant="text" length={length} />
        ))}
      </div>
      <div className="specimen-cell specimen-frame">
        <Skeleton variant="control" />
      </div>
      <div className="specimen-cell specimen-bar">
        {SIZES.map((size) => (
          <Skeleton key={size} variant="circle" size={size} />
        ))}
      </div>
    </div>
  ),
  parameters: { controls: { disable: true } },
};

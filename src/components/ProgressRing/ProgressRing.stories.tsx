import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { ProgressRing } from './ProgressRing';

const VALUES = [0, 25, 50, 75, 100] as const;

const meta = {
  title: 'Base Components/Data Display/ProgressRing',
  component: ProgressRing,
  args: { label: 'Steps done', value: 50, size: 'sm' },
  argTypes: {
    label: { control: 'text', description: 'Names what is in progress.' },
    value: { control: { type: 'number', min: 0, max: 100 } },
    max: { control: 'number' },
    size: { control: 'inline-radio', options: ['sm', 'md'] },
  },
} satisfies Meta<typeof ProgressRing>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with every prop via controls. */
export const Default: Story = {};

/** Both sizes from empty to done, and the ring with no known value. */
export const AllVariants: Story = {
  render: () => (
    <div className="specimen-grid" data-cols="7">
      <span></span>
      {VALUES.map((value) => (
        <span key={value}>{value}%</span>
      ))}
      <span>unknown</span>
      {(['sm', 'md'] as const).flatMap((size) => [
        <span key={`${size}-name`}>{size}</span>,
        ...VALUES.map((value) => (
          <ProgressRing
            key={`${size}-${value}`}
            label={`${size} ${value} percent`}
            value={value}
            size={size}
          />
        )),
        <ProgressRing key={`${size}-unknown`} label={`${size} working`} size={size} />,
      ])}
    </div>
  ),
  parameters: { controls: { disable: true } },
};

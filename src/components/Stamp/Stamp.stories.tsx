import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { Stamp } from './Stamp';

const TONES = ['neutral', 'signal'] as const;
const SIZES = ['md', 'sm'] as const;

const meta = {
  title: 'Base Components/Data Display/Stamp',
  component: Stamp,
  args: { children: 'v7', tone: 'neutral', size: 'md' },
  argTypes: {
    children: { control: 'text', description: 'The version, such as v7.' },
    tone: { control: 'inline-radio', options: TONES },
    size: { control: 'inline-radio', options: SIZES },
  },
} satisfies Meta<typeof Stamp>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with every prop via controls. */
export const Default: Story = {};

/** Each tone at both sizes. A stamp is static, so it has no interactive states. */
export const AllVariants: Story = {
  render: () => (
    <div className="specimen-grid" data-columns="3">
      <span />
      {SIZES.map((size) => (
        <span key={size}>{size}</span>
      ))}
      {TONES.flatMap((tone) => [
        <span key={`${tone}-name`}>{tone}</span>,
        ...SIZES.map((size) => (
          <span key={`${tone}-${size}`} className="specimen-cell">
            <Stamp tone={tone} size={size}>
              v7
            </Stamp>
          </span>
        )),
      ])}
    </div>
  ),
  parameters: { controls: { disable: true } },
};

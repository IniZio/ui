import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { Separator } from './Separator';

const ORIENTATIONS = ['horizontal', 'vertical'] as const;
const RANKS = ['line', 'strong', 'rule'] as const;

const meta = {
  title: 'Base Components/Data Display/Separator',
  component: Separator,
  args: { orientation: 'horizontal', rank: 'line', decorative: false },
  argTypes: {
    orientation: { control: 'inline-radio', options: ORIENTATIONS },
    rank: { control: 'inline-radio', options: RANKS },
    decorative: {
      control: 'boolean',
      description: 'Hides the separator from assistive technology.',
    },
  },
} satisfies Meta<typeof Separator>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with every prop via controls. */
export const Default: Story = {
  render: (args) => (
    <div className={args.orientation === 'vertical' ? 'specimen-bar' : 'specimen-frame'}>
      <span>Runs</span>
      <Separator {...args} />
      <span>Jobs</span>
    </div>
  ),
};

/** Both orientations at every rank, between two pieces of content. No interactive states. */
export const AllVariants: Story = {
  render: () => (
    <div className="specimen-grid">
      <span />
      {RANKS.map((rank) => (
        <span key={rank}>{rank}</span>
      ))}
      <span />
      <span />
      <span>horizontal</span>
      {RANKS.map((rank) => (
        <div key={rank} className="specimen-cell specimen-frame">
          <span>Runs</span>
          <Separator orientation="horizontal" rank={rank} />
          <span>Jobs</span>
        </div>
      ))}
      <span />
      <span />
      <span>vertical</span>
      {RANKS.map((rank) => (
        <div key={rank} className="specimen-cell specimen-bar">
          <span>Runs</span>
          <Separator orientation="vertical" rank={rank} />
          <span>Jobs</span>
        </div>
      ))}
    </div>
  ),
  parameters: { controls: { disable: true } },
};

import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { StatusBar } from './StatusBar';

const ITEMS = ['15 items', '1 selected', '16 open threads', '515.7 MB'];
const END = (
  <>
    <span>Sorted by name</span>
    <span>Compact</span>
  </>
);

const meta = {
  title: 'Base Components/Navigation/StatusBar',
  component: StatusBar,
  args: { items: ITEMS, end: END, live: false },
  argTypes: {
    items: { control: 'object', description: 'Facts about the list, in order.' },
    live: { control: 'boolean' },
  },
} satisfies Meta<typeof StatusBar>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with every prop via controls. */
export const Default: Story = {};

/** The items alone, with an end slot, and as a live region. A status bar has no hover or focus state. */
export const AllVariants: Story = {
  render: () => (
    <div className="specimen-grid" data-columns="2">
      <span>items</span>
      <StatusBar items={ITEMS} />
      <span>with end</span>
      <StatusBar items={ITEMS} end={END} />
      <span>live</span>
      <StatusBar items={['3 selected']} live />
    </div>
  ),
  parameters: { controls: { disable: true } },
};

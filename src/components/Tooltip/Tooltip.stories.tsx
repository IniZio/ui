import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { IconButton } from '../IconButton/IconButton';
import { Tooltip } from './Tooltip';

const meta = {
  title: 'Base Components/Overlays/Tooltip',
  component: Tooltip,
  args: {
    label: 'Rerun',
    children: <IconButton icon="play" label="Rerun" />,
  },
  argTypes: {
    label: { control: 'text' },
    children: { control: false },
  },
} satisfies Meta<typeof Tooltip>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with the label via controls. Hover or tab to the button. */
export const Default: Story = {};

/** Two toolbar buttons with tooltips, closed, as a page shows them. The gates open the first. */
export const AllVariants: Story = {
  render: () => (
    <div className="specimen-tooltips">
      <Tooltip label="Rerun">
        <IconButton icon="play" label="Rerun" />
      </Tooltip>
      <Tooltip label="Pause">
        <IconButton icon="pause" label="Pause" />
      </Tooltip>
    </div>
  ),
  parameters: { controls: { disable: true } },
};

import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { Button } from '../Button/Button';
import { Tooltip } from './Tooltip';

const meta = {
  title: 'Base Components/Overlays/Tooltip',
  component: Tooltip,
  args: {
    label: 'Run again with the same inputs',
    children: <Button>Rerun</Button>,
  },
  argTypes: {
    label: { control: 'text' },
    children: { control: false },
  },
} satisfies Meta<typeof Tooltip>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with the label via controls. Hover or tab to the button. An IconButton shows its own label this way already. */
export const Default: Story = {};

/** Two buttons with tooltips, closed, as a page shows them. The gates open the first. */
export const AllVariants: Story = {
  render: () => (
    <div className="specimen-tooltips">
      <Tooltip label="Run again with the same inputs">
        <Button>Rerun</Button>
      </Tooltip>
      <Tooltip label="Pause after the current step">
        <Button>Pause</Button>
      </Tooltip>
    </div>
  ),
  parameters: { controls: { disable: true } },
};

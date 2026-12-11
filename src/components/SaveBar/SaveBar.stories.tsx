import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { Button } from '../Button';
import { SaveBar } from './SaveBar';

const actions = (
  <>
    <Button>Discard</Button>
    <Button variant="primary">Save changes</Button>
  </>
);

const meta = {
  title: 'Base Components/Feedback/SaveBar',
  component: SaveBar,
  args: { message: 'Unsaved changes', actions },
  argTypes: {
    message: { control: 'text' },
    label: { control: 'text' },
    actions: { control: false },
  },
  parameters: { layout: 'padded' },
} satisfies Meta<typeof SaveBar>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with every prop via controls. */
export const Default: Story = {};

/** The bar with its message and two buttons, and with one button. It has no states of its own. */
export const AllVariants: Story = {
  render: () => (
    <div className="specimen-surfaces">
      <span>two buttons</span>
      <SaveBar message="Unsaved changes" actions={actions} />
      <span>one button</span>
      <SaveBar
        label="Draft"
        message="Draft not published"
        actions={<Button variant="primary">Publish</Button>}
      />
    </div>
  ),
  parameters: { controls: { disable: true } },
};

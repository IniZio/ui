import type { Meta, StoryObj } from '@storybook/react-vite';
import { useArgs } from 'storybook/preview-api';
import { Button } from '../Button/Button';
import { Dialog, DialogClose } from './Dialog';

const meta = {
  title: 'Base Components/Overlays/Dialog',
  component: Dialog,
  args: {
    open: true,
    title: 'Delete project?',
    text: 'This removes the project and its history. You cannot undo it.',
    actions: (
      <>
        <DialogClose render={<Button variant="quiet" />}>Cancel</DialogClose>
        <DialogClose render={<Button variant="destructive" />}>Delete</DialogClose>
      </>
    ),
    onOpenChange: () => {},
  },
  argTypes: {
    open: { control: 'boolean' },
    title: { control: 'text' },
    text: { control: 'text' },
    actions: { control: false },
    onOpenChange: { control: false },
  },
  parameters: { docs: { story: { inline: false, iframeHeight: 360 } } },
} satisfies Meta<typeof Dialog>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with every prop via controls. Closing the dialog sets open to false. */
export const Default: Story = {
  render: function DialogDefault(args) {
    const [, updateArgs] = useArgs();
    return <Dialog {...args} onOpenChange={(open) => updateArgs({ open })} />;
  },
};

/** Dialog has no variant or size props yet, so this shows its one open state. */
export const AllVariants: Story = {
  parameters: { controls: { disable: true } },
};

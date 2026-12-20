import type { Meta, StoryObj } from '@storybook/react-vite';
import { useArgs } from 'storybook/preview-api';
import { Button } from '../Button/Button';
import { Input } from '../Input/Input';
import { Dialog, DialogClose, DialogTrigger, type DialogProps } from './Dialog';

const meta = {
  title: 'Base Components/Overlays/Dialog',
  component: Dialog,
  args: {
    open: true,
    title: 'Delete project?',
    text: 'This removes the project and its history. You cannot undo it.',
    actions: (
      <>
        <DialogClose render={<Button />}>Cancel</DialogClose>
        <DialogClose render={<Button variant="destructive" />}>Delete</DialogClose>
      </>
    ),
    trigger: <DialogTrigger render={<Button />}>Delete project</DialogTrigger>,
    hint: true,
    onOpenChange: () => {},
  },
  argTypes: {
    open: { control: 'boolean' },
    hint: { control: 'boolean' },
    title: { control: 'text' },
    text: { control: 'text' },
    actions: { control: false },
    trigger: { control: false },
    onOpenChange: { control: false },
  },
  parameters: { docs: { story: { inline: false, iframeHeight: 360 } } },
} satisfies Meta<typeof Dialog>;

export default meta;
type Story = StoryObj<typeof meta>;

function DialogFromArgs(args: DialogProps) {
  const [, updateArgs] = useArgs();
  return <Dialog {...args} onOpenChange={(open) => updateArgs({ open })} />;
}

/** Play with every prop via controls. Closing the dialog sets open to false. */
export const Default: Story = { render: DialogFromArgs };

/** The trigger with the dialog closed, as a page shows it. The gates open it from the trigger. */
export const AllVariants: Story = {
  args: {
    open: false,
    children: <Input aria-label="Project name" placeholder="Project name" tabIndex={-1} />,
  },
  render: DialogFromArgs,
  parameters: { controls: { disable: true } },
};

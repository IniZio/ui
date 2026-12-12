import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { VisuallyHidden } from './VisuallyHidden';

const meta = {
  title: 'Base Components/Data Display/VisuallyHidden',
  component: VisuallyHidden,
  args: { children: 'Actions' },
  argTypes: { children: { control: 'text', description: 'Text read out, never shown.' } },
} satisfies Meta<typeof VisuallyHidden>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with the hidden text via controls. */
export const Default: Story = {};

/** A visible word with a hidden one beside it. Only the visible word takes room, and a screen reader says both. */
export const AllVariants: Story = {
  render: (args) => (
    <div className="specimen-cell">
      <span>Visible</span>
      <VisuallyHidden {...args} />
      <span>text</span>
    </div>
  ),
  parameters: { controls: { disable: true } },
};

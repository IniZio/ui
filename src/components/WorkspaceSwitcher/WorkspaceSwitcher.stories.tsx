import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { WorkspaceSwitcher } from './WorkspaceSwitcher';

const STATES = ['rest', 'hover', 'pressed', 'focus'] as const;

const meta = {
  title: 'Base Components/Navigation/WorkspaceSwitcher',
  component: WorkspaceSwitcher,
  args: { name: 'Northwind' },
  argTypes: {
    name: { control: 'text', description: 'Name of the workspace that is open.' },
    initial: { control: 'text', description: 'The letter in the mark.' },
  },
} satisfies Meta<typeof WorkspaceSwitcher>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with every prop via controls. */
export const Default: Story = {};

/** The button at rest, hovered, pressed and focused. */
export const AllVariants: Story = {
  render: (args) => (
    <div className="specimen-grid" data-columns="2">
      {STATES.flatMap((state) => [
        <span key={`${state}-name`}>{state}</span>,
        <WorkspaceSwitcher key={state} {...args} data-state={state} />,
      ])}
    </div>
  ),
  parameters: {
    controls: { disable: true },
    pseudo: {
      hover: '[data-state="hover"]',
      active: '[data-state="pressed"]',
      focusVisible: '[data-state="focus"]',
    },
  },
};

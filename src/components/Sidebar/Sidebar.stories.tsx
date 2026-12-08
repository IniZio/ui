import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { Sidebar } from './Sidebar';

const meta = {
  title: 'Base Components/Navigation/Sidebar',
  component: Sidebar,
  args: {
    label: 'Sections',
    groups: [
      {
        links: [
          { label: 'Overview', href: '#' },
          { label: 'Runs', href: '#', current: true },
          { label: 'Jobs', href: '#' },
        ],
      },
      {
        label: 'Workspace',
        links: [
          { label: 'Members', href: '#' },
          { label: 'Settings', href: '#' },
        ],
      },
    ],
  },
  argTypes: {
    label: { control: 'text' },
    groups: { control: 'object' },
  },
} satisfies Meta<typeof Sidebar>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with every prop via controls. */
export const Default: Story = {};

/** A group with no heading and a headed group, with a link in each state: current, rest, hover, pressed and focus. */
export const AllVariants: Story = {
  render: (args) => (
    <Sidebar
      {...args}
      groups={[
        {
          links: [
            { label: 'Current', href: '#', current: true, 'data-state': 'current' },
            { label: 'Rest', href: '#', 'data-state': 'rest' },
          ],
        },
        {
          label: 'Workspace',
          links: [
            { label: 'Hover', href: '#', 'data-state': 'hover' },
            { label: 'Pressed', href: '#', 'data-state': 'pressed' },
            { label: 'Focus', href: '#', 'data-state': 'focus' },
          ],
        },
      ]}
    />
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

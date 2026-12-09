import type { Meta, StoryObj } from '@storybook/react-vite';
import { Dashboard } from './Dashboard';

const meta = {
  title: 'Screens/Dashboard',
  component: Dashboard,
  tags: ['!autodocs'],
  parameters: { layout: 'fullscreen', controls: { disable: true } },
} satisfies Meta<typeof Dashboard>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Four stat blocks and two sections under a banner. */
export const Overview: Story = {};

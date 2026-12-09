import type { Meta, StoryObj } from '@storybook/react-vite';
import { RunsScreen } from './RunsPage';

const meta = {
  title: 'Screens/Runs',
  component: RunsScreen,
  tags: ['!autodocs'],
  parameters: { layout: 'fullscreen', controls: { disable: true } },
} satisfies Meta<typeof RunsScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Fourteen runs with status, coverage, duration and a row menu. One row is selected. */
export const Table: Story = {};

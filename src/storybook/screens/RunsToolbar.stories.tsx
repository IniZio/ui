import type { Meta, StoryObj } from '@storybook/react-vite';
import { RunsToolbarScreen } from './RunsToolbar';

const meta = {
  title: 'Screens/Runs toolbar',
  component: RunsToolbarScreen,
  tags: ['!autodocs'],
  parameters: { layout: 'fullscreen', controls: { disable: true } },
} satisfies Meta<typeof RunsToolbarScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Filter chips over a status-grouped table: priority bars, tags and collapsible group headers. Removing a chip widens the table. */
export const Default: Story = { name: 'Runs toolbar' };

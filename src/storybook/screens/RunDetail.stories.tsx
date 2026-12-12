import type { Meta, StoryObj } from '@storybook/react-vite';
import { RunDetailScreen } from './RunDetail';

const meta = {
  title: 'Screens/Run detail',
  component: RunDetailScreen,
  tags: ['!autodocs'],
  parameters: { layout: 'fullscreen', controls: { disable: true } },
} satisfies Meta<typeof RunDetailScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A run with a breadcrumb header, a steps list with a progress ring, an activity timeline, a Display popover, and a side pane of properties whose values open menus. */
export const Default: Story = { name: 'Run detail' };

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

/** A running run: header actions, a description, a steps list in a framed well with status, cache and time chips, the activity timeline with a comment box, and a properties pane whose values open menus. */
export const Default: Story = { name: 'Run detail' };

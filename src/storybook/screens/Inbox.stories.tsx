import type { Meta, StoryObj } from '@storybook/react-vite';
import { InboxScreen } from './Inbox';

const meta = {
  title: 'Screens/Inbox',
  component: InboxScreen,
  tags: ['!autodocs'],
  parameters: { layout: 'fullscreen', controls: { disable: true } },
} satisfies Meta<typeof InboxScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A greeting, a prompt box with project and mode pickers, tabs with counts, and twelve rows that show their actions on hover and focus. */
export const Home: Story = {};

/** The inbox Display popover, open under its button. */
export const DisplayOptions: Story = { args: { overlay: 'display' }, tags: ['overlay'] };

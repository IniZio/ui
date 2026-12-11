import type { Meta, StoryObj } from '@storybook/react-vite';
import { AskHome } from './AskHome';

const meta = {
  title: 'Screens/Ask home',
  component: AskHome,
  tags: ['!autodocs'],
  parameters: { layout: 'fullscreen', controls: { disable: true } },
} satisfies Meta<typeof AskHome>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A greeting, a prompt box, then the lists of what needs a person and what came back. */
export const Home: Story = {};

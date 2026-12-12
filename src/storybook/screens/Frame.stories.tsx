import type { Meta, StoryObj } from '@storybook/react-vite';
import { FrameScreen } from './Frame';

const meta = {
  title: 'Screens/Frame',
  component: FrameScreen,
  tags: ['!autodocs'],
  parameters: { layout: 'fullscreen', controls: { disable: true } },
} satisfies Meta<typeof FrameScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The frame at full width: a sidebar with counts, an unread badge, pinned status dots, folding groups, a docked Settings link and the person in the foot; the pane's header bar; and a row of tabs with counts over an empty pane. The toggle in the header folds the sidebar to the rail. */
export const Full: Story = {};

/** The same frame with the sidebar as the 56px rail: glyphs alone, a tooltip on hover and focus, and the unread count as a dot. */
export const Rail: Story = { args: { rail: true } };

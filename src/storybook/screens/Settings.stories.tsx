import type { Meta, StoryObj } from '@storybook/react-vite';
import { SettingsScreen } from './Settings';

const meta = {
  title: 'Screens/Settings',
  component: SettingsScreen,
  tags: ['!autodocs'],
  parameters: { layout: 'fullscreen', controls: { disable: true } },
} satisfies Meta<typeof SettingsScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Sections of setting rows with a text field, an invalid field with its message, selects, a segmented control, switches and a checkbox, a danger section, and the bar for unsaved changes. */
export const Form: Story = {};

/** The destructive confirmation, open over the form. */
export const ConfirmDelete: Story = { args: { confirm: true }, tags: ['overlay'] };

/** The success toast after saving. */
export const Saved: Story = { args: { saved: true }, tags: ['overlay'] };

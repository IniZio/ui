import type { Meta, StoryObj } from '@storybook/react-vite';
import { SettingsPage } from './SettingsPage';

const meta = {
  title: 'Screens/Settings',
  component: SettingsPage,
  tags: ['!autodocs'],
  parameters: { layout: 'fullscreen', controls: { disable: true } },
} satisfies Meta<typeof SettingsPage>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Tabs, three cards with fields (one in error), checkboxes and switches, and the bar for unsaved changes. */
export const Form: Story = {};

/** The destructive confirmation, open over the form. */
export const ConfirmDelete: Story = { args: { confirm: true }, tags: ['overlay'] };

/** The success toast after saving. */
export const Saved: Story = { args: { saved: true }, tags: ['overlay'] };

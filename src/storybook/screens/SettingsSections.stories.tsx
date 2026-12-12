import type { Meta, StoryObj } from '@storybook/react-vite';
import { SettingsSectionsScreen } from './SettingsSections';

const meta = {
  title: 'Screens/Settings sections',
  component: SettingsSectionsScreen,
  tags: ['!autodocs'],
  parameters: { layout: 'fullscreen', controls: { disable: true } },
} satisfies Meta<typeof SettingsSectionsScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Two sections of setting rows with an input, a select, switches, a checkbox and a segmented control, a danger section, and the bar for unsaved changes. */
export const Default: Story = { name: 'Settings sections' };

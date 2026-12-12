import type { Meta, StoryObj } from '@storybook/react-vite';
import { RunsScreen } from './Runs';

const meta = {
  title: 'Screens/Runs states',
  component: RunsScreen,
  tags: ['!autodocs'],
  parameters: { layout: 'fullscreen', controls: { disable: true } },
} satisfies Meta<typeof RunsScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The first load: the frame is there, and the rows are placeholders of the size they will have. */
export const Loading: Story = { args: { state: 'loading' } };

/** No run matches the filters, and the next step is one press away. */
export const Empty: Story = { args: { state: 'empty' } };

/** The request failed and the retry is running. */
export const Failed: Story = { args: { state: 'error' } };

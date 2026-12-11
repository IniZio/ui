import type { Meta, StoryObj } from '@storybook/react-vite';
import { userEvent, within } from 'storybook/test';
import { RunsScreen } from './RunsPage';

const meta = {
  title: 'Screens/Runs',
  component: RunsScreen,
  tags: ['!autodocs'],
  parameters: { layout: 'fullscreen', controls: { disable: true } },
} satisfies Meta<typeof RunsScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Fourteen runs with status, coverage, duration and a row menu. One row is selected. New run opens the dialog, Export shows a toast. */
export const Table: Story = {};

/** The New run dialog, open over the table. */
export const NewRun: Story = { args: { overlay: 'dialog' }, tags: ['overlay'] };

/** The row menu of the fourth run, open. */
export const RowMenu: Story = { args: { overlay: 'menu' }, tags: ['overlay'] };

/** The tooltip of the Next page button, after the pointer rests on it. */
export const Tooltip: Story = {
  tags: ['overlay'],
  play: async ({ canvasElement }) => {
    const next = await within(canvasElement).findByRole('button', { name: 'Next page' });
    await userEvent.hover(next);
    await within(document.body).findByRole('tooltip', undefined, { timeout: 3000 });
  },
};

/** The toast that Export shows. */
export const Toast: Story = { args: { overlay: 'toast' }, tags: ['overlay'] };

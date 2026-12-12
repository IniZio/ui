import type { Meta, StoryObj } from '@storybook/react-vite';
import { userEvent, within } from 'storybook/test';
import { RunsScreen } from './Runs';

const meta = {
  title: 'Screens/Runs',
  component: RunsScreen,
  tags: ['!autodocs'],
  parameters: { layout: 'fullscreen', controls: { disable: true } },
} satisfies Meta<typeof RunsScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Thirty runs under three status groups, with tabs and counts, a filter bar, row selection and a row menu on each row. */
export const Table: Story = {};

/** The row menu of run 1505 with its Assign to submenu open. */
export const RowMenu: Story = {
  args: { overlay: 'menu' },
  tags: ['overlay'],
  play: async () => {
    const assign = await within(document.body).findByRole('menuitem', { name: /Assign to/ });
    await userEvent.hover(assign);
    await within(document.body).findByRole('menuitemradio', { name: 'Ines Varga' });
  },
};

/** The Display popover, open under its button. */
export const DisplayOptions: Story = { args: { overlay: 'display' }, tags: ['overlay'] };

/** The New run dialog, open over the table. */
export const NewRun: Story = { args: { overlay: 'dialog' }, tags: ['overlay'] };

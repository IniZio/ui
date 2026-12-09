import type { Meta, StoryObj } from '@storybook/react-vite';
import { ResultPage } from './ResultPage';

const meta = {
  title: 'Screens/Result page',
  component: ResultPage,
  tags: ['!autodocs'],
  parameters: { layout: 'fullscreen', controls: { disable: true } },
} satisfies Meta<typeof ResultPage>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A finished piece of work with its evidence, checks and thread. */
export const Page: Story = {};

/** The same page with the comments sheet open on the Open tab. */
export const WithComments: Story = { args: { sheet: true }, tags: ['overlay'] };

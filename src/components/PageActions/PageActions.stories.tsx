import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { Button } from '../Button';
import { Icon } from '../Icon';
import { PageActions } from './PageActions';

const actions = (
  <>
    <Button>
      <Icon name="refresh" />
      Re-run
    </Button>
    <Button>
      <Icon name="close" />
      Cancel
    </Button>
  </>
);

const meta = {
  title: 'Base Components/Navigation/PageActions',
  component: PageActions,
  args: { children: actions, label: 'Run actions' },
  argTypes: { children: { control: false }, label: { control: 'text' } },
} satisfies Meta<typeof PageActions>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with every prop via controls. */
export const Default: Story = {};

/** Two primary actions of a page. Below 640px wide they are a bar on the bottom edge. It has no states of its own. */
export const AllVariants: Story = {
  render: () => <PageActions label="Run actions">{actions}</PageActions>,
  parameters: { controls: { disable: true } },
};

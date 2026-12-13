import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { Button } from '../Button';
import { Icon } from '../Icon';
import { PageHead } from './PageHead';

const meta = {
  title: 'Base Components/Navigation/PageHead',
  component: PageHead,
  parameters: { layout: 'padded' },
  args: { title: 'Runs', subtitle: '24 runs in the last 7 days' },
  argTypes: {
    title: { control: 'text', description: 'The page title.' },
    subtitle: { control: 'text', description: 'Short muted note on the title baseline.' },
    description: { control: 'text', description: 'Muted paragraph under the title.' },
    actions: { control: false },
  },
} satisfies Meta<typeof PageHead>;

export default meta;
type Story = StoryObj<typeof meta>;

const DESCRIPTION =
  'Every run from the last seven days, grouped by pipeline. Reruns keep the original start time, so a retried run appears once with its latest result, and cancelled runs stay listed.';

const LONG_SUBTITLE =
  'main, release/2026-12, release/2026-11, release/2026-10, every feature branch with an open pull request, the nightly schedule, the weekly dependency sweep and the monthly audit';

const actions = (
  <>
    <Button variant="quiet">
      <Icon name="upload" />
      Export
    </Button>
    <Button>
      <Icon name="funnel" />
      Filter
    </Button>
    <Button disabled>
      <Icon name="pause" />
      Pause
    </Button>
    <Button variant="danger">
      <Icon name="stop" />
      Cancel all
    </Button>
    <Button variant="primary">
      <Icon name="play" />
      New run
    </Button>
  </>
);

/** Play with every prop via controls. */
export const Default: Story = { args: { actions } };

/** Title with subtitle and actions, title with subtitle, title alone, a title with a description under it, and a subtitle too long for its line, which is cut with an ellipsis while the actions keep their place. The title takes focus from code. No interactive states. */
export const AllVariants: Story = {
  render: (args) => (
    <div className="specimen-stack">
      <PageHead {...args} actions={actions} />
      <PageHead {...args} title="Releases" />
      <PageHead {...args} title="Settings" subtitle={undefined} />
      <PageHead
        {...args}
        title="Pipelines"
        subtitle="6 pipelines"
        description={DESCRIPTION}
        actions={
          <Button variant="primary">
            <Icon name="play" />
            Rerun failed
          </Button>
        }
        data-example="description"
      />
      <PageHead
        {...args}
        title="Branches"
        subtitle={LONG_SUBTITLE}
        actions={
          <Button variant="primary">
            <Icon name="play" />
            Rerun failed
          </Button>
        }
        data-example="long"
      />
      <PageHead {...args} title="Inbox" subtitle={undefined} hideOnPhone />
    </div>
  ),
  parameters: { controls: { disable: true } },
};

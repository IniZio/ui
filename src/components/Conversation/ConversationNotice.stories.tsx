import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { Icon } from '../Icon';
import { ConversationNotice } from './ConversationNotice';

const meta = {
  title: 'Base Components/Data Display/Conversation Notice',
  component: ConversationNotice,
  args: {
    tone: 'plain',
    mark: <Icon name="status-wait" />,
    title: 'Waiting for a runner',
    action: <a href="#status">View status</a>,
    children: 'The queue has 3 jobs ahead. This usually takes under a minute.',
    detail: 'queue: ci-linux\nposition: 3',
  },
  argTypes: {
    tone: { control: 'inline-radio', options: ['plain', 'bad'] },
    title: { control: 'text' },
    children: { control: 'text' },
    detail: { control: 'text' },
    mark: { control: false },
    action: { control: false },
  },
  parameters: { layout: 'padded' },
} satisfies Meta<typeof ConversationNotice>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with every prop through the controls. */
export const Playground: Story = {
  render: (args) => (
    <div className="specimen-cards">
      <ConversationNotice {...args} />
    </div>
  ),
};

/** Both tones with every slot filled. A bad notice is announced as an alert, a plain one as a status. */
export const Tones: Story = {
  render: () => (
    <div className="specimen-cards">
      <ConversationNotice
        mark={<Icon name="status-wait" />}
        title="Waiting for a runner"
        action={<a href="#status">View status</a>}
        detail={'queue: ci-linux\nposition: 3'}
      >
        The queue has 3 jobs ahead. This usually takes under a minute.
      </ConversationNotice>
      <ConversationNotice
        tone="bad"
        mark={<Icon name="status-bad" />}
        title="The build failed"
        action={<button type="button">Retry</button>}
        detail={'exit code 1\nci/node-image.test.ts: expected 24, got 22'}
      >
        One test still pins the old Node version.
      </ConversationNotice>
    </div>
  ),
  parameters: { controls: { disable: true } },
};

/** A title of 120 characters wraps as text, and the action follows its last line. */
export const LongTitle: Story = {
  render: () => (
    <div className="specimen-cards">
      <ConversationNotice
        tone="bad"
        mark={<Icon name="status-bad" />}
        title="Could not reach the build runner after three attempts, so the images were not built and nothing was pushed"
        action={<button type="button">Retry</button>}
      />
    </div>
  ),
  parameters: { controls: { disable: true } },
};

/** With no mark the content takes the whole width. */
export const NoMark: Story = {
  render: () => (
    <div className="specimen-cards">
      <ConversationNotice
        title="Waiting for the builds"
        action={<a href="#status">View status</a>}
      />
      <ConversationNotice tone="bad" title="Could not save the draft">
        Check your connection and try again.
      </ConversationNotice>
    </div>
  ),
  parameters: { controls: { disable: true } },
};

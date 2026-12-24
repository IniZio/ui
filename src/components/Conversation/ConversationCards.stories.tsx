import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { Button } from '../Button';
import { Icon } from '../Icon';
import { Input } from '../Input';
import { Conversation, ConversationMessage } from './Conversation';
import { ConversationCard } from './ConversationCard';
import { ConversationNotice } from './ConversationNotice';

const meta = {
  title: 'Base Components/Data Display/Conversation Cards',
  component: Conversation,
  args: { 'aria-label': 'Upgrade Node in the CI images' },
  argTypes: {
    'aria-label': { control: 'text', description: 'Names the log.' },
    children: { control: false, description: 'The messages, cards and notices, in order.' },
  },
  parameters: {
    controls: { disable: true },
    docs: {
      description: {
        component:
          'Cards and notices between the messages of a Conversation, at the width of a phone and of a desktop column.',
      },
    },
  },
} satisfies Meta<typeof Conversation>;

export default meta;
type Story = StoryObj<typeof meta>;

const column = (
  <Conversation aria-label="Upgrade Node in the CI images">
    <ConversationMessage from="person">
      Upgrade Node to 24 in the CI images and make sure the builds still pass.
    </ConversationMessage>
    <ConversationMessage from="agent">
      Two images pin <code>node:22</code>. I need one answer before I open the pull request.
    </ConversationMessage>
    <ConversationCard
      tone="attention"
      mark={<Icon name="status-attention" />}
      label="Question from the agent"
      time="10:42"
      title="Which branch should I open the pull request against?"
      text="The repository has two release branches, and the change applies to both."
      meta="Asked while checking the CI images"
      actions={
        <>
          <Input aria-label="Branch name" placeholder="release/24" />
          <Button variant="primary">Send</Button>
        </>
      }
    />
    <ConversationNotice
      mark={<Icon name="status-wait" />}
      title="Waiting for a runner"
      action={<a href="#status">View status</a>}
      text="The queue has 3 jobs ahead."
    />
    <ConversationMessage from="person">Use release/24.</ConversationMessage>
    <ConversationNotice
      tone="bad"
      mark={<Icon name="status-bad" />}
      title="The build failed"
      action={<button type="button">Retry</button>}
      text="One test still pins the old Node version."
      detail={'exit code 1\nci/node-image.test.ts: expected 24, got 22'}
    />
    <ConversationMessage from="agent">
      I will fix the test and run the build again.
    </ConversationMessage>
  </Conversation>
);

/** A card and two notices between messages, in a column 390px wide, as on a phone. */
export const At390: Story = {
  render: () => <div className="specimen-conversation-390">{column}</div>,
};

/** The same column 720px wide. */
export const At720: Story = {
  render: () => <div className="specimen-conversation-720">{column}</div>,
};

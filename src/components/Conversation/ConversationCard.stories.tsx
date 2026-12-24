import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { Button } from '../Button';
import { Icon } from '../Icon';
import { Input } from '../Input';
import { ConversationCard } from './ConversationCard';

const meta = {
  title: 'Base Components/Data Display/Conversation Card',
  component: ConversationCard,
  args: {
    mark: <Icon name="status-attention" />,
    tone: 'attention',
    label: 'Question from the agent',
    time: '10:42',
    title: 'Which branch should I open the pull request against?',
    headingLevel: 3,
    text: 'The repository has two release branches, and the change applies to both.',
    meta: 'Asked while checking the CI images',
    actions: (
      <>
        <Input aria-label="Branch name" placeholder="release/24" />
        <Button variant="primary">Send</Button>
      </>
    ),
  },
  argTypes: {
    tone: { control: 'inline-radio', options: ['neutral', 'attention'] },
    headingLevel: { control: 'inline-radio', options: [2, 3, 4] },
    label: { control: 'text' },
    time: { control: 'text' },
    title: { control: 'text' },
    text: { control: 'text' },
    meta: { control: 'text' },
    mark: { control: false },
    actions: { control: false },
    children: { control: false, description: 'Your own content between the meta and the actions.' },
  },
  parameters: { layout: 'padded' },
} satisfies Meta<typeof ConversationCard>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with every prop through the controls. */
export const Playground: Story = {
  render: (args) => (
    <div className="specimen-cards">
      <ConversationCard {...args} />
    </div>
  ),
};

/** Both tones with every slot filled, and your own content between the meta and the actions. */
export const Tones: Story = {
  render: () => (
    <div className="specimen-cards">
      <ConversationCard
        mark={<Icon name="message-circle" />}
        label="Note from the agent"
        time="09:15"
        title="The build matrix changed"
        text="Three images now build on Node 24, and one still pins the old version."
        meta="Shown once per run"
        actions={<Button>Dismiss</Button>}
      >
        <ul>
          <li>Dockerfile.ci</li>
          <li>ci/matrix.json</li>
        </ul>
      </ConversationCard>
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
            <Button>Skip</Button>
          </>
        }
      />
    </div>
  ),
  parameters: { controls: { disable: true } },
};

/** A title long enough to wrap on three lines stays balanced inside the card. */
export const LongTitle: Story = {
  render: () => (
    <div className="specimen-cards">
      <ConversationCard
        tone="attention"
        mark={<Icon name="status-attention" />}
        label="Question from the agent"
        time="10:42"
        title="Should the agent open one pull request that bumps every image to Node 24 together, or one pull request for each image so that a failing build blocks only its own change?"
        actions={<Button variant="primary">Open one pull request</Button>}
      />
    </div>
  ),
  parameters: { controls: { disable: true } },
};

/** The smallest card, a label and a title, with no mark, time, text, meta or actions. */
export const LabelAndTitle: Story = {
  render: () => (
    <div className="specimen-cards">
      <ConversationCard label="Question" title="Is the staging database safe to reset?" />
    </div>
  ),
  parameters: { controls: { disable: true } },
};

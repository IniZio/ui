import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { Button } from '../Button';
import { Composer } from '../Composer';
import { Icon } from '../Icon';
import { Input } from '../Input';
import { List, ListItem } from '../List';
import {
  Conversation,
  ConversationActivity,
  ConversationMessage,
  ConversationStatus,
  ConversationStep,
} from './Conversation';
import { ConversationCard } from './ConversationCard';
import { ConversationNotice } from './ConversationNotice';

const meta = {
  title: 'Base Components/Data Display/Conversation',
  component: Conversation,
  args: { 'aria-label': 'Upgrade Node in the CI images' },
  argTypes: {
    'aria-label': { control: 'text', description: 'Names the log.' },
    children: {
      control: false,
      description: 'The messages, activities, cards and notices, in order.',
    },
  },
} satisfies Meta<typeof Conversation>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with the label. The column holds a message from each side, one activity and the status line. */
export const Default: Story = {
  render: (args) => (
    <div className="specimen-conversation">
      <Conversation {...args}>
        <ConversationMessage from="person">
          Upgrade Node to 24 in the CI images.
        </ConversationMessage>
        <ConversationMessage from="agent">
          I will look for every image that pins <code>node:22</code> first.
        </ConversationMessage>
        <ConversationActivity label="Searched 3 files" glyph="search">
          <li>Dockerfile.ci</li>
          <li>ci/node-image.yml</li>
          <li>ci/matrix.json</li>
        </ConversationActivity>
        <ConversationStatus lead={<Icon name="status-run" />}>
          Working on step 1 of 3
        </ConversationStatus>
      </Conversation>
    </div>
  ),
};

/** A full conversation: a person's message, a message from someone else under their name, a folded turn that opens to messages and activities, a plan with a step done, in hand and next, a running and a failed activity, two result links in a List, the status line, a card that asks a question, a plain and a bad notice, and the Composer under the column. */
export const AllVariants: Story = {
  render: () => (
    <div className="specimen-conversation">
      <Conversation aria-label="Upgrade Node in the CI images">
        <ConversationMessage from="person">
          Upgrade Node to 24 in the CI images and make sure the builds still pass.
        </ConversationMessage>
        <ConversationActivity nested label="Worked for 38m · 13 steps" glyph="history">
          <ConversationMessage from="agent">
            Two images pin <code>node:22</code>. I will check how the runner picks its version.
          </ConversationMessage>
          <ConversationActivity label="Read 3 files" glyph="file-text">
            <li>Dockerfile.ci</li>
            <li>ci/node-image.yml</li>
            <li>ci/matrix.json</li>
          </ConversationActivity>
        </ConversationActivity>
        <ConversationMessage from="agent">
          The runner reads <code>.nvmrc</code>, so I will bump the base image and that file
          together.
        </ConversationMessage>
        <ConversationMessage from="agent" prose>
          <p>
            Three files pin the version, and the <a href="#runner-notes">runner notes</a> say why.
          </p>
          <ul>
            <li>
              <code>Dockerfile.ci</code> sets the base image
            </li>
            <li>
              <code>.nvmrc</code> sets the runner version
            </li>
          </ul>
          <pre>
            <code>docker build -f Dockerfile.ci .</code>
          </pre>
        </ConversationMessage>
        <ConversationActivity label="Plan" glyph="list" defaultOpen>
          <ConversationStep state="done">Find the images that pin Node 22</ConversationStep>
          <ConversationStep state="now">
            Bump <code>node</code> in the base image
          </ConversationStep>
          <ConversationStep state="next">Run the image builds</ConversationStep>
        </ConversationActivity>
        <ConversationActivity label="Ran pnpm test" glyph="terminal" status="failed" defaultOpen>
          <li>12 passed, 1 failed</li>
          <li>FAIL ci/node-image.test.ts</li>
        </ConversationActivity>
        <ConversationActivity
          label="Ran docker build --build-arg NODE_VERSION=24 --target ci --tag registry.example.com/ci/node:24 -f Dockerfile.ci ."
          glyph="terminal"
        >
          <li>Image built in 41s</li>
        </ConversationActivity>
        <ConversationActivity label="Building the node:24 image" glyph="terminal" status="running">
          <li>docker build -f Dockerfile.ci .</li>
        </ConversationActivity>
        <ConversationMessage from="person" author="Eli">
          Did the old image still build before the change?
        </ConversationMessage>
        <ConversationMessage from="agent">
          One test pinned the old version, so I fixed it. Both pull requests are open.
        </ConversationMessage>
        <List aria-label="Results">
          <ListItem
            href="#pull-412"
            leading={<Icon name="git-branch" />}
            title="Update Node to 24 in the CI images"
            meta="#412"
          />
          <ListItem
            href="#pull-413"
            leading={<Icon name="git-branch" />}
            title="Pin the Node version in the build matrix"
            meta="#413"
          />
        </List>
        <ConversationStatus lead={<Icon name="status-run" />}>
          Waiting for the builds
        </ConversationStatus>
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
          text="The queue has 3 jobs ahead. This usually takes under a minute."
          detail={'queue: ci-linux\nposition: 3'}
        />
        <ConversationNotice
          tone="bad"
          mark={<Icon name="status-bad" />}
          title="The build failed"
          action={<button type="button">Retry</button>}
        />
      </Conversation>
      <Composer
        label="Message"
        placeholder="Reply to the agent…"
        end={
          <Button type="submit" variant="primary">
            Send
          </Button>
        }
      />
    </div>
  ),
  parameters: { controls: { disable: true } },
};

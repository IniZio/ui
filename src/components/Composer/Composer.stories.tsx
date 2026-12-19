import type { Meta, StoryObj } from '@storybook/react-vite';
import type { ComponentProps } from 'react';
import '../../storybook/specimen.css';
import { Badge } from '../Badge';
import { Button } from '../Button';
import { Icon } from '../Icon';
import { IconButton } from '../IconButton';
import { Select } from '../Select';
import { Composer } from './Composer';

const meta = {
  title: 'Base Components/Forms/Composer',
  component: Composer,
  args: {
    label: 'Message',
    placeholder: 'Ask your workspace, or describe a change…',
    hint: true,
    variant: 'default',
    note: '',
    disabled: false,
  },
  argTypes: {
    label: { control: 'text' },
    placeholder: { control: 'text' },
    hint: { control: 'boolean' },
    variant: { control: 'inline-radio', options: ['default', 'hero', 'inline'] },
    note: { control: 'text' },
    disabled: { control: 'boolean' },
    start: { control: false },
    end: { control: false },
  },
  parameters: { layout: 'padded' },
} satisfies Meta<typeof Composer>;

export default meta;
type Story = StoryObj<typeof meta>;

const repository = (
  <Select aria-label="Repository" defaultValue="harbor-shop">
    <option value="harbor-shop">example-org/harbor-shop</option>
    <option value="ferry-tickets">example-org/ferry-tickets</option>
  </Select>
);

/** Play with every prop via controls. Ctrl or Cmd with Enter submits. */
export const Default: Story = {
  render: (args) => (
    <div className="specimen-composers">
      <Composer
        {...args}
        start={repository}
        end={
          <Button type="submit" variant="primary">
            Start
          </Button>
        }
      />
    </div>
  ),
};

const branch = (
  <Select variant="quiet" mono size="sm" aria-label="Branch" defaultValue="main">
    <option value="main">main</option>
    <option value="release">release</option>
  </Select>
);

const send = (
  <IconButton type="submit" variant="accent" round icon="arrow-up" label="Send message" />
);

/** The home screen box: hero variant, a note under the controls on a phone, a quiet mono picker and the round accent send in the end slot. */
export const Hero: Story = {
  render: (args) => (
    <div className="specimen-composers">
      <Composer
        {...args}
        variant="hero"
        hint={false}
        note="Opens pull requests. Never merges."
        start={<Button variant="quiet">Attach</Button>}
        end={
          <>
            {branch}
            {send}
          </>
        }
      />
    </div>
  ),
};

const longRepository = (
  <Button variant="quiet" style={{ minWidth: 0, maxWidth: '100%' }}>
    <span
      style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
    >
      example-org/a-repository-with-a-very-long-name-that-keeps-going
    </span>
  </Button>
);

/** A long control in the end slot: the slot shrinks and the button truncates with an ellipsis, so the foot stays on one row and the note sits under it. Narrow the window to 320px to see it. */
export const LongEndControl: Story = {
  render: (args) => (
    <div className="specimen-composers">
      <Composer
        {...args}
        variant="hero"
        hint={false}
        note="Opens pull requests. Never merges."
        start={<IconButton icon="upload" label="Attach" />}
        end={
          <>
            {longRepository}
            {send}
          </>
        }
      />
    </div>
  ),
};

const reply = (
  <Button type="submit" size="sm">
    Send
  </Button>
);

/** Four one-row boxes: an empty one, one with three lines of text, a disabled one that gives its reason as the placeholder, and one with a quiet start control and a note. */
function InlineBoxes(args: ComponentProps<typeof Composer>) {
  return (
    <>
      <Composer
        {...args}
        label="Message, inline"
        placeholder="Reply to the thread…"
        hint={false}
        variant="inline"
        end={reply}
      />
      <Composer
        {...args}
        label="Message, inline, three lines"
        hint={false}
        variant="inline"
        defaultValue={
          'Fix the flaky login test.\nIt fails about one run in ten.\nCheck the retry first.'
        }
        end={reply}
      />
      <Composer
        {...args}
        label="Message, inline, disabled"
        placeholder="Sam has the keyboard."
        hint={false}
        variant="inline"
        disabled
        end={
          <Button type="submit" size="sm" disabled>
            Send
          </Button>
        }
      />
      <Composer
        {...args}
        label="Message, inline, start and note"
        placeholder="Reply to the thread…"
        hint={false}
        variant="inline"
        note="Replies are public."
        start={<IconButton icon="upload" label="Attach" />}
        end={reply}
      />
    </>
  );
}

/** The one-row box for a reply: inline variant, one control high at rest, growing with its text, with the controls on its last line. */
export const Inline: Story = {
  render: (args) => (
    <div className="specimen-composers">
      <InlineBoxes {...args} />
    </div>
  ),
};

const closed = (
  <Button type="submit" size="sm" disabled>
    Send
  </Button>
);

/** A disabled inline box shows its reason in full. A short one stays on one row, and a long one wraps and grows, with the controls on its last line. */
export const DisabledReason: Story = {
  render: (args) => (
    <div className="specimen-composers">
      <Composer
        {...args}
        label="Message, short reason"
        placeholder="Sam has the keyboard."
        hint={false}
        variant="inline"
        disabled
        end={closed}
      />
      <Composer
        {...args}
        label="Message, long reason"
        placeholder="Replies are closed while the administrator of the group keeps this thread locked. Ask them to unlock it before you reply here."
        hint={false}
        variant="inline"
        disabled
        end={closed}
      />
    </div>
  ),
};

/** An empty box with the hint, one with the pointer on it, one with focus, one that has grown with its text, a hero box with a note, a hero box with focus inside, four inline boxes, a docked one and a disabled one. The inline boxes come before the docked one, which covers the bottom of a phone window. */
export const AllVariants: Story = {
  render: (args) => (
    <div className="specimen-composers">
      <Composer
        {...args}
        label="Message"
        start={repository}
        end={
          <Button type="submit" variant="primary">
            Start
          </Button>
        }
      />
      <Composer
        {...args}
        label="Message, hover"
        hint={false}
        data-state="hover"
        start={<Button variant="quiet">Attach</Button>}
        end={<Button variant="primary">Send</Button>}
      />
      <Composer
        {...args}
        label="Message, focus"
        hint={false}
        data-state="focus"
        defaultValue="Partial refund on checkout orders"
        start={<Button variant="quiet">Browse recipes</Button>}
        end={<Button variant="primary">Send now</Button>}
      />
      <Composer
        {...args}
        label="Message, long"
        hint={false}
        defaultValue={
          'Fix the flaky login test.\nIt fails about one run in ten on CI.\nCheck the retry in the fixture first.\nThen run the suite three times.'
        }
        start={
          <>
            <Badge tone="info" glyph="status-run">
              2 running
            </Badge>
            <Button variant="quiet">
              <Icon name="upload" />
              Attach
            </Button>
          </>
        }
        end={<Button variant="primary">Send later</Button>}
      />
      <Composer
        {...args}
        label="Message, hero"
        hint={false}
        variant="hero"
        note="Opens pull requests. Never merges."
        start={<Button variant="quiet">Attach</Button>}
        end={
          <>
            {branch}
            {send}
          </>
        }
      />
      <Composer
        {...args}
        label="Message, hero focus"
        hint={false}
        variant="hero"
        data-state="focus"
        start={<Button variant="quiet">Attach</Button>}
        end={send}
      />
      <InlineBoxes {...args} />
      <Composer
        {...args}
        label="Message, docked"
        hint={false}
        dock
        start={<Button variant="quiet">Attach</Button>}
        end={<Button variant="primary">Send</Button>}
      />
      <Composer
        {...args}
        label="Message, disabled"
        hint={false}
        disabled
        start={
          <Button variant="quiet" disabled>
            Attach file
          </Button>
        }
        end={
          <Button variant="primary" disabled>
            Wait
          </Button>
        }
      />
    </div>
  ),
  parameters: {
    controls: { disable: true },
    pseudo: { hover: '[data-state="hover"]', focusVisible: '[data-state="focus"]' },
  },
};

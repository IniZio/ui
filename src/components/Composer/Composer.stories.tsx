import type { Meta, StoryObj } from '@storybook/react-vite';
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
    variant: { control: 'inline-radio', options: ['default', 'hero'] },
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
  <IconButton type="submit" variant="accent" shape="round" icon="arrow-up" label="Send message" />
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

/** An empty box with the hint, one with the pointer on it, one with focus, one that has grown with its text, a docked one, a disabled one, a hero box with a note, and a hero box with focus inside. */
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

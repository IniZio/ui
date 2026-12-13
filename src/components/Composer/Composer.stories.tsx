import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { Badge } from '../Badge';
import { Button } from '../Button';
import { Icon } from '../Icon';
import { Select } from '../Select';
import { Composer } from './Composer';

const meta = {
  title: 'Base Components/Forms/Composer',
  component: Composer,
  args: {
    label: 'Message',
    placeholder: 'Ask your workspace, or describe a change…',
    hint: true,
    disabled: false,
  },
  argTypes: {
    label: { control: 'text' },
    placeholder: { control: 'text' },
    hint: { control: 'boolean' },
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

/** An empty box with the hint, one with the pointer on it, one with focus, one that has grown with its text, and a disabled one. */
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

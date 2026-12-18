import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import '../../storybook/specimen.css';
import { Disclosure } from './Disclosure';

const BODY = 'The deploy waits for the queue to drain.';
const LONG = 'Configuration notes for the staging rollout of the new queue workers';

const meta = {
  title: 'Base Components/Data Display/Disclosure',
  component: Disclosure,
  args: { label: 'Setup notes', size: 'md', defaultOpen: false, children: BODY },
  argTypes: {
    label: { control: 'text', description: 'The text of the head.' },
    size: { control: 'inline-radio', options: ['md', 'sm'] },
    defaultOpen: { control: 'boolean', description: 'Whether the content shows at first.' },
    open: { control: false, description: 'Set it to keep the open state yourself.' },
    onOpenChange: { control: false },
    children: { control: 'text', description: 'The content that folds.' },
  },
  parameters: { layout: 'padded' },
} satisfies Meta<typeof Disclosure>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with every prop via controls. */
export const Default: Story = {};

/** Closed and open at md, closed and open at sm, a long label in a 240px box that ends in an ellipsis, and one disclosure inside another. A disclosure has no forced states: the head is a native summary. */
export const AllVariants: Story = {
  render: () => (
    <div className="specimen-grid specimen-disclosures" data-columns="2">
      <span>closed</span>
      <Disclosure label="Setup notes">{BODY}</Disclosure>
      <span>open</span>
      <Disclosure label="Setup notes" defaultOpen>
        {BODY}
      </Disclosure>
      <span>sm</span>
      <Disclosure label="Setup notes" size="sm">
        {BODY}
      </Disclosure>
      <span>sm open</span>
      <Disclosure label="Setup notes" size="sm" defaultOpen>
        {BODY}
      </Disclosure>
      <span>long label · 240px</span>
      <div className="specimen-disclosure">
        <Disclosure label={LONG}>{BODY}</Disclosure>
      </div>
      <span>nested</span>
      <div className="specimen-disclosure">
        <Disclosure label="Rollout" defaultOpen>
          {BODY}
          <Disclosure label="Queue workers" size="sm">
            {BODY}
          </Disclosure>
        </Disclosure>
      </div>
    </div>
  ),
  parameters: { controls: { disable: true } },
};

/** The head with the keyboard ring, as it shows after Tab. */
export const KeyboardFocus: Story = {
  render: () => (
    <Disclosure label="Setup notes" data-focus>
      {BODY}
    </Disclosure>
  ),
  parameters: {
    controls: { disable: true },
    pseudo: { focusVisible: '[data-focus] > summary' },
  },
};

function ControlledDisclosure() {
  const [open, setOpen] = useState(false);
  return (
    <Disclosure
      label={open ? 'Hide setup notes' : 'Show setup notes'}
      open={open}
      onOpenChange={setOpen}
    >
      {BODY}
    </Disclosure>
  );
}

/** The owner keeps the state with open and onOpenChange. */
export const Controlled: Story = {
  render: () => <ControlledDisclosure />,
  parameters: { controls: { disable: true } },
};

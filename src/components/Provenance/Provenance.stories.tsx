import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { Provenance } from './Provenance';

const meta = {
  title: 'Base Components/Data Display/Provenance',
  component: Provenance,
  args: { label: 'via MCP', source: 'claude-code' },
  argTypes: {
    label: { control: 'text', description: 'Where it came from, in words.' },
    source: { control: 'text', description: 'The origin, in the mono face.' },
    href: { control: 'text', description: 'Makes the source a link.' },
  },
} satisfies Meta<typeof Provenance>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with every prop via controls. */
export const Default: Story = {};

/** A label with a source, with a linked source, and a label alone. */
export const AllVariants: Story = {
  render: () => (
    <div className="specimen-grid" data-columns="2">
      <span>source</span>
      <span className="specimen-cell">
        <Provenance label="via MCP" source="claude-code" />
      </span>
      <span>link</span>
      <span className="specimen-cell">
        <Provenance label="via MCP" source="claude-code" href="/tools/claude-code" />
      </span>
      <span>label only</span>
      <span className="specimen-cell">
        <Provenance label="uploaded" />
      </span>
    </div>
  ),
  parameters: { controls: { disable: true } },
};

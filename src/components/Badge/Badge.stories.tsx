import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { Badge } from './Badge';

const TONES = [
  { tone: 'neutral', label: 'Draft', glyph: 'status-neutral' },
  { tone: 'accent', label: 'Beta', glyph: 'box' },
  { tone: 'ok', label: 'Passed', glyph: 'status-ok' },
  { tone: 'warn', label: 'Waiting', glyph: 'status-warn' },
  { tone: 'bad', label: 'Failed', glyph: 'status-bad' },
  { tone: 'info', label: 'Queued', glyph: 'status-info' },
] as const;

const meta = {
  title: 'Base Components/Data Display/Badge',
  component: Badge,
  args: { children: 'Beta', tone: 'neutral' },
  argTypes: {
    children: { control: 'text', description: 'Badge label.' },
    tone: { control: 'inline-radio', options: TONES.map((t) => t.tone) },
    glyph: { control: false },
  },
} satisfies Meta<typeof Badge>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with every prop via controls. */
export const Default: Story = {};

/** Each tone, as a plain label and with a leading glyph. A badge is static, so it has no interactive states. */
export const AllVariants: Story = {
  render: () => (
    <div className="specimen-grid" data-columns="3">
      <span />
      <span>label</span>
      <span>with glyph</span>
      {TONES.flatMap(({ tone, label, glyph }) => [
        <span key={`${tone}-name`}>{tone}</span>,
        <span key={`${tone}-plain`} className="specimen-cell">
          <Badge tone={tone}>{label}</Badge>
        </span>,
        <span key={`${tone}-glyph`} className="specimen-cell">
          <Badge tone={tone} glyph={glyph}>
            {label}
          </Badge>
        </span>,
      ])}
    </div>
  ),
  parameters: { controls: { disable: true } },
};

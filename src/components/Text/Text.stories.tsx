import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { Text } from './Text';

const TONES = ['default', 'muted', 'faint'] as const;
const SIZES = ['body', 'small'] as const;

const meta = {
  title: 'Base Components/Data Display/Text',
  component: Text,
  args: {
    children: 'Updated just now',
    as: 'span',
    tone: 'muted',
    size: 'body',
    weight: 'normal',
    truncate: false,
    wrap: 'normal',
  },
  argTypes: {
    children: { control: 'text', description: 'The text to show.' },
    as: { control: 'inline-radio', options: ['span', 'p', 'div'] },
    tone: { control: 'inline-radio', options: TONES },
    size: { control: 'inline-radio', options: SIZES },
    weight: { control: 'inline-radio', options: ['normal', 'strong'] },
    truncate: { control: 'boolean' },
    wrap: { control: 'inline-radio', options: ['normal', 'anywhere'] },
  },
} satisfies Meta<typeof Text>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with every prop via controls. */
export const Default: Story = {};

/** Every tone at both sizes in normal and strong weight, then a long block that is cut at the end of its line, and a long value that wraps anywhere. */
export const AllVariants: Story = {
  render: () => (
    <div className="specimen-text">
      {TONES.flatMap((tone) =>
        SIZES.flatMap((size) => [
          <span key={`${tone}-${size}-name`}>{`${tone} · ${size}`}</span>,
          <Text key={`${tone}-${size}`} tone={tone} size={size}>
            Updated just now by Priya
          </Text>,
          <Text key={`${tone}-${size}-strong`} tone={tone} size={size} weight="strong">
            Updated just now by Priya
          </Text>,
        ]),
      )}
      <span>truncate</span>
      <Text as="p" tone="muted" truncate>
        Needs a decision on the shipping fee, and whether gift cards are refunded as cash, before
        the refund can go out.
      </Text>
      <span />
      <span>wrap anywhere</span>
      <Text as="p" tone="muted" wrap="anywhere">
        4f2a9c1e7b3d5a60c8e1f9d2b4a7c3e5f0a8d6b1c9e2f4a7d3b5c8e0f1a2b3c4
      </Text>
      <span />
      <span>code</span>
      <Text>
        Started on <Text as="code">main</Text> at commit 4f2a9c1
      </Text>
      <span />
    </div>
  ),
  parameters: { controls: { disable: true } },
};

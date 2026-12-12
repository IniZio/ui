import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { Avatar } from './Avatar';

const SIZES = ['sm', 'md', 'lg'] as const;
const PEOPLE = [
  { label: 'two words', name: 'Priya Nair' },
  { label: 'one word', name: 'Ada' },
  { label: 'three words', name: 'Clara Winifred Hutton' },
  { label: 'accented', name: 'Ünal Öz' },
  { label: 'explicit', name: 'Service account', initials: 'SA' },
] as const;
const BADGES = [
  { label: 'mention', glyph: 'at-sign', text: 'mentioned you' },
  { label: 'failure', glyph: 'close', text: 'failed', tone: 'bad' },
  { label: 'review', glyph: 'eye', text: 'wants a review' },
  { label: 'question', glyph: 'circle-help', text: 'asks a question' },
  { label: 'done', glyph: 'tick', text: 'finished' },
] as const;

const meta = {
  title: 'Base Components/Data Display/Avatar',
  component: Avatar,
  args: { name: 'Priya Nair', size: 'md' },
  argTypes: {
    name: { control: 'text', description: 'Who the avatar stands for.' },
    initials: { control: 'text', description: 'Letters to show. Defaults to the name initials.' },
    size: { control: 'inline-radio', options: SIZES },
  },
} satisfies Meta<typeof Avatar>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with every prop via controls. */
export const Default: Story = {};

/** Every size, with initials from one, two and three word names, accents and an explicit override, and a row of corner badges. No interactive states. */
export const AllVariants: Story = {
  render: () => (
    <div className="specimen-grid">
      <span />
      {PEOPLE.map(({ label }) => (
        <span key={label}>{label}</span>
      ))}
      {SIZES.flatMap((size) => [
        <span key={size}>{size}</span>,
        ...PEOPLE.map(({ label, ...person }) => (
          <span key={`${size}-${label}`} className="specimen-cell">
            <Avatar {...person} size={size} />
          </span>
        )),
      ])}
      <span>badge</span>
      {BADGES.map(({ label, glyph, text, ...badge }) => (
        <span key={label} className="specimen-cell">
          <Avatar name="Priya Nair" size="md" badge={{ glyph, label: text, ...badge }} />
        </span>
      ))}
    </div>
  ),
  parameters: { controls: { disable: true } },
};

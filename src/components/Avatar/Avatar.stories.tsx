import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import type { TagHue } from '../Tag';
import { Avatar } from './Avatar';

const SIZES = ['xs', 'sm', 'md', 'lg'] as const;
const PEOPLE = [
  { label: 'two words', name: 'Priya Nair' },
  { label: 'one word', name: 'Ada' },
  { label: 'three words', name: 'Clara Winifred Hutton' },
  { label: 'accented', name: 'Ünal Öz' },
  { label: 'explicit', name: 'Service account', initials: 'SA' },
  { label: 'agent', name: 'Claude', kind: 'agent' },
  { label: 'monogram', name: 'Claude', kind: 'agent', monogram: 'Cl' },
] as const;
const BADGES = [
  { label: 'mention', glyph: 'at-sign', text: 'mentioned you' },
  { label: 'failure', glyph: 'close', text: 'failed', tone: 'bad' },
  { label: 'review', glyph: 'eye', text: 'wants a review' },
  { label: 'question', glyph: 'circle-help', text: 'asks a question' },
  { label: 'done', glyph: 'tick', text: 'finished' },
] as const;
const HUES: readonly TagHue[] = ['red', 'amber', 'green', 'blue', 'purple'];

const meta = {
  title: 'Base Components/Data Display/Avatar',
  component: Avatar,
  args: { name: 'Priya Nair', size: 'md' },
  argTypes: {
    name: { control: 'text', description: 'Who the avatar stands for.' },
    kind: {
      control: 'inline-radio',
      options: ['person', 'agent'],
      description: 'A person is round with initials. An agent is a rounded square with a glyph.',
    },
    initials: { control: 'text', description: 'Letters to show. Defaults to the name initials.' },
    monogram: {
      control: 'text',
      description:
        'One or two characters in an agent square, in place of the glyph. At xs only the first shows.',
    },
    size: { control: 'inline-radio', options: SIZES },
    hue: {
      control: 'select',
      options: ['neutral', 'red', 'amber', 'green', 'blue', 'purple', 'teal'],
    },
  },
} satisfies Meta<typeof Avatar>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with every prop via controls. */
export const Default: Story = {};

/** Every size, with initials from one, two and three word names, accents and an explicit override, an agent beside them, a row of corner badges and a row of person hues. No interactive states. */
export const AllVariants: Story = {
  render: () => (
    <div className="specimen-grid" data-cols="8">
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
      <span />
      <span />
      <span>hue</span>
      {HUES.map((hue) => (
        <span key={hue} className="specimen-cell">
          <Avatar name="Priya Nair" size="md" hue={hue} />
        </span>
      ))}
      <span />
      <span />
      <span>teal</span>
      <span className="specimen-cell">
        <Avatar
          name="Mateo Tran"
          size="md"
          hue="teal"
          badge={{ glyph: 'at-sign', label: 'mentioned you' }}
        />
      </span>
    </div>
  ),
  parameters: { controls: { disable: true } },
};

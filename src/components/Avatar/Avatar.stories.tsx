import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { Avatar } from './Avatar';

const SIZES = ['sm', 'md', 'lg'] as const;
const PEOPLE = [
  { label: 'two words', name: 'Newman Chan' },
  { label: 'one word', name: 'Ada' },
  { label: 'three words', name: 'Clara Winifred Hutton' },
  { label: 'accented', name: 'Ünal Öz' },
  { label: 'explicit', name: 'Service account', initials: 'SA' },
] as const;

const meta = {
  title: 'Base Components/Data Display/Avatar',
  component: Avatar,
  args: { name: 'Newman Chan', size: 'md' },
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

/** Every size, with initials from one, two and three word names, accents and an explicit override. No interactive states. */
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
    </div>
  ),
  parameters: { controls: { disable: true } },
};

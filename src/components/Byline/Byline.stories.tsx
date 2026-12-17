import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { Table, TableCell, TableRow } from '../Table';
import { Byline } from './Byline';

const LONG_NOTE = 'Claude Code via the review queue';
const NARROW = [
  { label: '320px', box: 'specimen-row-narrow' },
  { label: '260px', box: 'specimen-props' },
  { label: '140px', box: 'specimen-frame' },
] as const;

const meta = {
  title: 'Base Components/Data Display/Byline',
  component: Byline,
  args: { name: 'Staff', note: 'Claude Code', size: 'xs', avatar: true },
  argTypes: {
    name: { control: 'text', description: 'Who did it.' },
    note: {
      control: 'text',
      description: 'A muted remark after the name. Pass it bare: the brackets are added.',
    },
    size: { control: 'inline-radio', options: ['xs', 'sm'] },
    kind: { control: 'inline-radio', options: ['person', 'agent'] },
    hue: {
      control: 'select',
      options: ['neutral', 'red', 'amber', 'green', 'blue', 'purple', 'teal'],
    },
    initials: { control: 'text', description: 'Letters in a person mark.' },
    monogram: { control: 'text', description: 'Letters in an agent mark.' },
    avatar: { control: 'boolean', description: 'false draws no mark.' },
  },
} satisfies Meta<typeof Byline>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with every prop via controls. */
export const Default: Story = {};

/** A name alone, with a note, an agent mark, the sm mark, no mark, then the same long line in boxes of three widths so the cut order shows: the note first, then the name, and the mark never shrinks. The last row sits in a table cell. */
export const AllVariants: Story = {
  render: () => (
    <div className="specimen-grid" data-columns="2">
      <span>name</span>
      <Byline name="Staff" />
      <span>note</span>
      <Byline name="Staff" note="Claude Code" />
      <span>agent</span>
      <Byline name="Claude" kind="agent" monogram="Cl" note="Staff" />
      <span>sm</span>
      <Byline name="Staff" note="Claude Code" size="sm" />
      <span>no mark</span>
      <Byline name="Staff" note="Claude Code" avatar={false} />
      {NARROW.flatMap(({ label, box }) => [
        <span key={`${label}-label`}>{label}</span>,
        <div key={label} className={box}>
          <Byline name="Staff on the release rota" note={LONG_NOTE} />
        </div>,
      ])}
      <span>table cell</span>
      <Table aria-label="Edits">
        <thead>
          <tr>
            <TableCell header>Change</TableCell>
            <TableCell header>By</TableCell>
          </tr>
        </thead>
        <tbody>
          <TableRow>
            <TableCell>Tighten retry window</TableCell>
            <TableCell>
              <Byline name="Staff" note="Claude Code" />
            </TableCell>
          </TableRow>
        </tbody>
      </Table>
    </div>
  ),
  parameters: { controls: { disable: true } },
};

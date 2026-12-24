import type { Meta, StoryObj } from '@storybook/react-vite';
import { PAGES } from '../../storybook/pages';
import '../../storybook/specimen.css';
import { Thumb } from '../Thumb/Thumb';
import { LinkChip, LinkChips } from './LinkChip';

const meta = {
  title: 'Base Components/Navigation/LinkChip',
  component: LinkChip,
  args: { href: '#saved', label: 'Weekly review', glyph: 'history', meta: '2d ago' },
  argTypes: {
    href: { control: 'text', description: 'Where the link goes.' },
    label: { control: 'text' },
    meta: { control: 'text' },
    count: { control: 'text' },
    glyph: { control: 'select', options: [undefined, 'history', 'book-open'] },
    picture: { control: false },
  },
} satisfies Meta<typeof LinkChip>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with every prop via controls. */
export const Default: Story = {};

/** A chip with a glyph and meta, with a glyph and a count, and with a picture, meta and a count. Then its hover and focus states, and three chips in a wrapping row. */
export const AllVariants: Story = {
  render: () => (
    <div className="specimen-grid" data-columns="2">
      <span>glyph · meta</span>
      <LinkChip href="#saved" label="Weekly review" glyph="history" meta="2d ago" />
      <span>glyph · count</span>
      <LinkChip href="#notes" label="Release notes" glyph="book-open" count="4" />
      <span>picture · meta · count</span>
      <LinkChip
        href="#pricing"
        label="Pricing page"
        picture={<Thumb src={PAGES[0]} alt="" size="micro" />}
        meta="Edited today"
        count="12"
      />
      <span>hover</span>
      <LinkChip href="#saved" label="Weekly review" glyph="history" data-state="hover" />
      <span>focus</span>
      <LinkChip href="#saved" label="Weekly review" glyph="history" data-state="focus" />
      <span>row</span>
      <LinkChips aria-label="Shortcuts">
        <LinkChip href="#saved" label="Weekly review" glyph="history" meta="2d ago" />
        <LinkChip href="#notes" label="Release notes" glyph="book-open" count="4" />
        <LinkChip href="#plain" label="Plain" />
      </LinkChips>
    </div>
  ),
  parameters: {
    controls: { disable: true },
    pseudo: { hover: '[data-state="hover"]', focusVisible: '[data-state="focus"]' },
  },
};

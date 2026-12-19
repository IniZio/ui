import type { Meta, StoryObj } from '@storybook/react-vite';
import { IMAGES, PAGES } from '../../storybook/pages';
import '../../storybook/specimen.css';
import { Icon } from '../Icon';
import { Thumb, ThumbMosaic } from './Thumb';

const items = (count: number) =>
  PAGES.slice(0, count).map((src, at) => ({ src, alt: `Page ${at + 1}` }));
const fallback = <Icon name="file-text" />;

const meta = {
  title: 'Base Components/Data Display/Thumb',
  component: Thumb,
  args: { src: PAGES[0], alt: '', size: 'micro', fallback },
  argTypes: {
    src: { control: 'text', description: 'The picture. Without it the fallback shows.' },
    alt: { control: 'text', description: 'What the picture shows.' },
    size: { control: 'inline-radio', options: ['micro', 'fill'] },
    fit: { control: 'inline-radio', options: ['cover', 'contain'] },
    fallback: { control: false },
  },
} satisfies Meta<typeof Thumb>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with every prop via controls. */
export const Default: Story = {};

/** A micro Thumb with its picture and with its fallback, a fill Thumb with both, then a folder mosaic of four, three, two and one pictures. */
export const AllVariants: Story = {
  render: () => (
    <div className="specimen-grid" data-columns="2">
      <span>micro</span>
      <Thumb src={PAGES[0]} alt="" size="micro" fallback={fallback} />
      <span>micro, no picture</span>
      <Thumb alt="" size="micro" fallback={fallback} />
      <span>fill</span>
      <Thumb src={PAGES[1]} alt="" size="fill" fallback={fallback} />
      <span>fill, no picture</span>
      <Thumb alt="" size="fill" fallback={fallback} />
      <span>mosaic of four</span>
      <ThumbMosaic items={items(4)} />
      <span>mosaic of three</span>
      <ThumbMosaic items={items(3)} />
      <span>mosaic of two</span>
      <ThumbMosaic items={items(2)} />
      <span>mosaic of one</span>
      <ThumbMosaic items={items(1)} />
    </div>
  ),
  parameters: { controls: { disable: true } },
};

/** fit contain in a fill box: a wide picture, a tall one and a small one, each whole and centred, the small one at its own size. */
export const FitContain: Story = {
  render: () => (
    <div className="specimen-grid" data-columns="2">
      <span>wide</span>
      <Thumb src={IMAGES.wide} alt="" size="fill" fit="contain" fallback={fallback} />
      <span>tall</span>
      <Thumb src={PAGES[0]} alt="" size="fill" fit="contain" fallback={fallback} />
      <span>small</span>
      <Thumb src={IMAGES.small} alt="" size="fill" fit="contain" fallback={fallback} />
    </div>
  ),
  parameters: { controls: { disable: true } },
};

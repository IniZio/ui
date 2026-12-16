import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { Icon } from '../Icon';
import { Thumb, ThumbMosaic } from './Thumb';

const PAGES = [
  'data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22160%22%20height%3D%22320%22%3E%3Crect%20width%3D%22160%22%20height%3D%22320%22%20fill%3D%22%235b7fd1%22%2F%3E%3Crect%20x%3D%2216%22%20y%3D%2216%22%20width%3D%22128%22%20height%3D%2212%22%20fill%3D%22%23fff%22%20opacity%3D%22.8%22%2F%3E%3Crect%20x%3D%2216%22%20y%3D%2240%22%20width%3D%2296%22%20height%3D%228%22%20fill%3D%22%23fff%22%20opacity%3D%22.5%22%2F%3E%3C%2Fsvg%3E',
  'data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22160%22%20height%3D%22320%22%3E%3Crect%20width%3D%22160%22%20height%3D%22320%22%20fill%3D%22%23c98a4b%22%2F%3E%3Crect%20x%3D%2216%22%20y%3D%2216%22%20width%3D%22128%22%20height%3D%2212%22%20fill%3D%22%23fff%22%20opacity%3D%22.8%22%2F%3E%3Crect%20x%3D%2216%22%20y%3D%2240%22%20width%3D%2296%22%20height%3D%228%22%20fill%3D%22%23fff%22%20opacity%3D%22.5%22%2F%3E%3C%2Fsvg%3E',
  'data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22160%22%20height%3D%22320%22%3E%3Crect%20width%3D%22160%22%20height%3D%22320%22%20fill%3D%22%235aa27c%22%2F%3E%3Crect%20x%3D%2216%22%20y%3D%2216%22%20width%3D%22128%22%20height%3D%2212%22%20fill%3D%22%23fff%22%20opacity%3D%22.8%22%2F%3E%3Crect%20x%3D%2216%22%20y%3D%2240%22%20width%3D%2296%22%20height%3D%228%22%20fill%3D%22%23fff%22%20opacity%3D%22.5%22%2F%3E%3C%2Fsvg%3E',
  'data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22160%22%20height%3D%22320%22%3E%3Crect%20width%3D%22160%22%20height%3D%22320%22%20fill%3D%22%23a15fb3%22%2F%3E%3Crect%20x%3D%2216%22%20y%3D%2216%22%20width%3D%22128%22%20height%3D%2212%22%20fill%3D%22%23fff%22%20opacity%3D%22.8%22%2F%3E%3Crect%20x%3D%2216%22%20y%3D%2240%22%20width%3D%2296%22%20height%3D%228%22%20fill%3D%22%23fff%22%20opacity%3D%22.5%22%2F%3E%3C%2Fsvg%3E',
];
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

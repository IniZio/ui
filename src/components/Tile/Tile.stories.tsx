import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { Icon } from '../Icon';
import { IconButton } from '../IconButton';
import { Tile, TileGrid } from './Tile';

const thumbnail = <Icon name="file-text" />;

const meta = {
  title: 'Base Components/Data Display/Tile',
  component: Tile,
  args: {
    name: 'Checkout flow, Android',
    meta: 'v3 · 2h ago',
    selected: false,
    thumbnail,
    glyph: <Icon name="file-text" />,
    actions: <IconButton icon="dots" size="sm" label="Actions for Checkout flow, Android" />,
  },
  argTypes: {
    name: { control: 'text', description: 'The name, on one line.' },
    meta: { control: 'text', description: 'Muted text under the name.' },
    selected: { control: 'boolean' },
    thumbnail: { control: false },
    glyph: { control: false },
    actions: { control: false },
  },
} satisfies Meta<typeof Tile>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with every prop via controls. */
export const Default: Story = {
  render: (args) => (
    <TileGrid>
      <Tile {...args} />
    </TileGrid>
  ),
};

/** A grid of tiles at rest, hovered, pressed and selected, one with a name too long for its line, a tile each for an image, video and audio file, a folder with no thumbnail, then a compact grid of 160px columns. Each grid fits as many columns as its width holds. */
export const AllVariants: Story = {
  render: () => (
    <div className="specimen-well specimen-well-fluid">
      <TileGrid aria-label="Artifacts">
        <Tile data-state="rest" thumbnail={thumbnail} name="Rest" meta="v3 · 2h ago" />
        <Tile data-state="hover" thumbnail={thumbnail} name="Hover" meta="v1 · 5m ago" />
        <Tile data-state="pressed" thumbnail={thumbnail} name="Pressed" meta="v2 · Yesterday" />
        <Tile selected thumbnail={thumbnail} name="Selected" meta="v7 · Just now" />
        <Tile
          selected
          data-state="hover"
          thumbnail={thumbnail}
          name="Selected · hover"
          meta="v4 · Mon"
        />
        <Tile
          thumbnail={thumbnail}
          glyph={<Icon name="file-text" />}
          name="Checkout flow regression across every supported browser"
          meta="v12 · 3 days ago · Ines Varga"
          actions={<IconButton icon="dots" size="sm" label="Actions for Checkout flow" />}
        />
        <Tile
          thumbnail={thumbnail}
          glyph={<Icon name="file-image" />}
          name="Onboarding hero.png"
          meta="PNG · 1.2 MB"
        />
        <Tile
          thumbnail={thumbnail}
          glyph={<Icon name="file-video" />}
          name="Checkout walkthrough.mp4"
          meta="MP4 · 48 MB"
        />
        <Tile glyph={<Icon name="file-audio" />} name="Support call.m4a" meta="M4A · 6 MB" />
        <Tile
          glyph={<Icon name="folder" />}
          name="Design reviews"
          meta="14 items · 1h ago"
          actions={<IconButton icon="dots" size="sm" label="Actions for Design reviews" />}
        />
      </TileGrid>
      <TileGrid density="compact" aria-label="Compact artifacts">
        <Tile thumbnail={thumbnail} name="Compact" meta="v1 · 1h ago" />
        <Tile selected thumbnail={thumbnail} name="Compact selected" meta="v2 · 2h ago" />
        <Tile thumbnail={thumbnail} name="Compact three" meta="v3 · 3h ago" />
        <Tile thumbnail={thumbnail} name="Compact four" meta="v4 · 4h ago" />
        <Tile thumbnail={thumbnail} name="Compact five" meta="v5 · 5h ago" />
      </TileGrid>
    </div>
  ),
  parameters: {
    controls: { disable: true },
    pseudo: {
      hover: '[data-state="hover"]',
      active: '[data-state="pressed"]',
    },
  },
};

import type { Meta, StoryObj } from '@storybook/react-vite';
import { Fragment, useState } from 'react';
import { PAGES } from '../../storybook/pages';
import '../../storybook/specimen.css';
import { Icon } from '../Icon';
import { GroupHeader } from '../GroupHeader';
import { IconButton } from '../IconButton';
import { ContextMenu, MenuItem } from '../Menu';
import { Text } from '../Text';
import { Thumb, ThumbMosaic } from '../Thumb';
import { Tile, TileGrid, TileGroups } from './Tile';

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

const PICKS = [
  { name: 'Brief', meta: 'v1 · 1h ago' },
  { name: 'Wireframes', meta: 'v4 · 2h ago' },
  { name: 'Ledger notes', meta: 'v7 · Just now' },
  { name: 'Launch plan', meta: 'v2 · Mon' },
  { name: 'Retro', meta: 'v3 · Dec 1' },
] as const;

const GROUPS = [
  { name: 'Today', picks: PICKS.slice(0, 3) },
  { name: 'Earlier', picks: PICKS.slice(3) },
] as const;

/** Two groups with one selection: Ledger notes is selected and the tab stop, Launch plan shows keyboard focus. Each tile's actions button is for the pointer, out of the tab order. */
function SelectableTiles() {
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set(['Ledger notes']));
  return (
    <TileGroups
      selection={{
        tiles: PICKS.map((pick) => pick.name),
        selected,
        onSelectedChange: setSelected,
      }}
    >
      {GROUPS.map((group) => (
        <Fragment key={group.name}>
          <GroupHeader
            name={group.name}
            count={group.picks.length}
            expanded
            controls={`tiles-${group.name}`}
          />
          <TileGrid id={`tiles-${group.name}`} aria-label={group.name}>
            {group.picks.map((pick) => (
              <Tile
                key={pick.name}
                value={pick.name}
                data-state={pick.name === 'Launch plan' ? 'focus' : undefined}
                thumbnail={thumbnail}
                name={pick.name}
                meta={pick.meta}
                actions={<IconButton icon="dots" size="sm" label={`Actions for ${pick.name}`} />}
              />
            ))}
          </TileGrid>
        </Fragment>
      ))}
    </TileGroups>
  );
}

/** A grid of tiles at rest, hovered, pressed and selected, one with a name too long for its line, a tile each for an image, video and audio file, a folder with no thumbnail, then a compact grid of 160px columns, a grid of size sm and one of size lg with a picture and a folder mosaic, then two groups of tiles with one selection, one tile selected and one with keyboard focus. Each grid fits as many columns as its width holds. */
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
      <TileGrid size="sm" aria-label="Small artifacts">
        <Tile thumbnail={thumbnail} name="Small" meta="v1 · 1h ago" />
        <Tile thumbnail={thumbnail} name="Small two" meta="v2 · 2h ago" />
        <Tile thumbnail={thumbnail} name="Small three" meta="v3 · 3h ago" />
      </TileGrid>
      <TileGrid size="lg" aria-label="Large artifacts">
        <Tile
          thumbnail={<Thumb src={PAGES[0]} alt="" size="fill" />}
          glyph={<Icon name="file-text" />}
          name="Checkout flow, Android"
          meta="v3 · 2h ago"
        />
        <Tile
          thumbnail={
            <ThumbMosaic items={PAGES.map((src, at) => ({ src, alt: `Page ${at + 1}` }))} />
          }
          glyph={<Icon name="folder" />}
          name="Design reviews"
          meta="4 items · 1h ago"
        />
        <Tile thumbnail={thumbnail} name="Large three" meta="v3 · 3h ago" />
      </TileGrid>
      <SelectableTiles />
    </div>
  ),
  parameters: {
    controls: { disable: true },
    pseudo: {
      hover: '[data-state="hover"]',
      active: '[data-state="pressed"]',
      focusVisible: '[data-state="focus"]',
    },
  },
};

const SIZES = [
  { size: 'sm', name: 'Small', tiles: 5 },
  { size: 'md', name: 'Medium', tiles: 4 },
  { size: 'lg', name: 'Large', tiles: 3 },
] as const;

/** Each size at the default density, then at compact, in grids 688px wide. Compact is 0.8 of the size in use, so each compact grid fits one more column than its default above, as a file browser keeps a person's size and still fits more tiles beside an open preview pane. */
export const CompactSizes: Story = {
  render: () => (
    <div style={{ display: 'grid', gridTemplateColumns: 'max-content 688px', gap: 12 }}>
      {SIZES.flatMap(({ size, name, tiles }) =>
        (['default', 'compact'] as const).map((density) => (
          <Fragment key={size + density}>
            <Text tone="muted" size="small">
              {density === 'compact' ? `${name}, compact` : name}
            </Text>
            <TileGrid size={size} density={density} aria-label={`${name}, ${density}`}>
              {Array.from({ length: tiles }, (_, at) => (
                <Tile
                  key={at}
                  thumbnail={thumbnail}
                  name={`${name} ${at + 1}`}
                  meta="v1 · 1h ago"
                />
              ))}
            </TileGrid>
          </Fragment>
        )),
      )}
    </div>
  ),
  parameters: { controls: { disable: true } },
};

/** A grid with selection, as a table's rows select: a click selects one tile, Cmd or Ctrl adds or drops one, Shift selects a range. The tiles are one tab stop; Left and Right step in reading order, Up and Down move a row in the columns shown, Home and End go to the ends, and the selection follows. Shift extends it, Cmd or Ctrl moves focus alone, Space toggles a tile, Cmd or Ctrl A selects them all, Escape clears them, and Enter or a double click opens a tile. Narrow the window and Up and Down follow the new columns. Each tile's menu opens from its actions button, a right-click, or Shift+F10 and the ContextMenu key on the focused tile. */
export const Selection: Story = {
  render: () => <FileTiles />,
  parameters: { controls: { disable: true } },
};

const FILES = [...PICKS.map((pick) => pick.name), 'Personas', 'Roadmap', 'Pricing'];

function FileTiles() {
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set(['Wireframes']));
  const [opened, setOpened] = useState('');
  const names = FILES;
  return (
    <div className="specimen-well specimen-well-fluid">
      <TileGrid
        aria-label="Files"
        selection={{
          tiles: names,
          selected,
          onSelectedChange: setSelected,
          onActivate: setOpened,
        }}
      >
        {names.map((name) => (
          <ContextMenu
            key={name}
            target={
              <Tile
                value={name}
                thumbnail={thumbnail}
                glyph={<Icon name="file-text" />}
                name={name}
                meta={`${selected.has(name) ? 'Selected' : 'v1'}${opened === name ? ' · Opened' : ''}`}
                actions={<IconButton icon="dots" size="sm" label={`Actions for ${name}`} />}
              />
            }
          >
            <MenuItem onClick={() => setOpened(name)}>Open</MenuItem>
            <MenuItem>Rename</MenuItem>
            <MenuItem tone="danger">Delete</MenuItem>
          </ContextMenu>
        ))}
      </TileGrid>
    </div>
  );
}

/** A browse screen groups its tiles under headers, as a file browser groups by date. TileGroups holds one selection for every grid inside it, and the tiles are one tab stop. Down from the last row of Today goes to the nearest column of Earlier's first row, Up comes back, and Left and Right step on in reading order. */
export const Groups: Story = {
  render: () => <GroupedFiles />,
  parameters: { controls: { disable: true } },
};

const DATED = [
  { name: 'Today', files: ['Brief', 'Wireframes', 'Ledger notes', 'Launch plan', 'Retro'] },
  { name: 'Earlier this week', files: ['Personas', 'Roadmap', 'Pricing'] },
  { name: 'Last month', files: ['Kickoff deck', 'Research notes', 'Budget', 'Hiring plan'] },
] as const;

function GroupedFiles() {
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set(['Wireframes']));
  return (
    <div className="specimen-well specimen-well-fluid">
      <TileGroups
        selection={{
          tiles: DATED.flatMap((group) => group.files),
          selected,
          onSelectedChange: setSelected,
        }}
      >
        {DATED.map((group, i) => (
          <Fragment key={group.name}>
            <GroupHeader
              name={group.name}
              count={group.files.length}
              expanded
              controls={`dated-${i}`}
            />
            <TileGrid id={`dated-${i}`} aria-label={group.name}>
              {group.files.map((name) => (
                <ContextMenu
                  key={name}
                  target={
                    <Tile
                      value={name}
                      thumbnail={thumbnail}
                      glyph={<Icon name="file-text" />}
                      name={name}
                      meta={selected.has(name) ? 'Selected' : 'v1'}
                      actions={<IconButton icon="dots" size="sm" label={`Actions for ${name}`} />}
                    />
                  }
                >
                  <MenuItem>Open</MenuItem>
                  <MenuItem>Rename</MenuItem>
                  <MenuItem tone="danger">Delete</MenuItem>
                </ContextMenu>
              ))}
            </TileGrid>
          </Fragment>
        ))}
      </TileGroups>
    </div>
  );
}

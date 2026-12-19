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
import { holdFrame } from '../../storybook/drag-frame';
import { Tile, TileGrid, TileGroups } from './Tile';

const thumbnail = <Icon name="file-text" />;

const meta = {
  title: 'Base Components/Data Display/Tile',
  component: Tile,
  args: {
    name: 'Checkout flow, Android',
    meta: 'v3 · 2h ago',
    selected: false,
    bare: false,
    thumbnail,
    glyph: <Icon name="file-text" />,
    actions: <IconButton icon="dots" size="sm" label="Actions for Checkout flow, Android" />,
  },
  argTypes: {
    name: { control: 'text', description: 'The name, on one line.' },
    meta: { control: 'text', description: 'Muted text under the name.' },
    selected: { control: 'boolean' },
    bare: {
      control: 'boolean',
      description: 'Draws the frame with no card, for an item with no picture such as a folder.',
    },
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
        frame: true,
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

const LINKED = [
  { id: 'spec', name: 'Spec', meta: 'v1 · 1h ago' },
  { id: 'plan', name: 'Plan', meta: 'v4 · 2h ago' },
  {
    id: 'checkout',
    name: 'Checkout flow regression across every supported browser',
    meta: 'v12 · 3 days ago',
  },
] as const;

/** A grid with selection whose tiles have an href: the name is the link, and Plan is selected. */
function LinkedTiles() {
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set(['Plan']));
  return (
    <TileGrid
      aria-label="Linked files"
      selection={{
        tiles: LINKED.map((item) => item.name),
        selected,
        onSelectedChange: setSelected,
      }}
    >
      {LINKED.map((item) => (
        <Tile
          key={item.id}
          value={item.name}
          href={`#${item.id}`}
          thumbnail={thumbnail}
          name={item.name}
          meta={item.meta}
          actions={<IconButton icon="dots" size="sm" label={`Actions for ${item.name}`} />}
        />
      ))}
    </TileGrid>
  );
}

/** A grid of tiles at rest, hovered, pressed and selected, one with a name too long for its line, a tile each for an image, video and audio file, a folder with no thumbnail, a bare folder with no card, then a compact grid of 160px columns, a grid of size sm and one of size lg with a picture and a folder mosaic, then two groups of tiles with one selection, one tile selected and one with keyboard focus, then a grid with selection whose tiles link from their names, one name cut short. Each grid fits as many columns as its width holds. */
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
        <Tile bare glyph={<Icon name="folder" />} name="Archive" meta="9 items · Mon" />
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
      <div className="os-tile-selection-frame" aria-hidden="true" hidden />
      <LinkedTiles />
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

/** A grid with selection whose tiles have an href. The name is a link over the whole name line: a press on it follows the link and leaves the selection alone, and a press anywhere else on the tile selects it. Tab reaches each link after the tile. The first name shows the underline on hover. */
export const NameLinks: Story = {
  render: () => (
    <div className="specimen-well specimen-well-fluid">
      <LinkedTiles />
    </div>
  ),
  parameters: { controls: { disable: true } },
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

const BROWSE = [
  { folder: true, name: 'Design reviews', meta: '14 items · 1h ago' },
  { folder: false, name: 'Brief', meta: 'v1 · 1h ago' },
  { folder: true, name: 'Archive', meta: '9 items · Mon' },
  { folder: false, name: 'Wireframes', meta: 'v4 · 2h ago' },
  { folder: false, name: 'Ledger notes', meta: 'v7 · Just now' },
  { folder: true, name: 'Research', meta: '3 items · Dec 1' },
  { folder: false, name: 'Launch plan', meta: 'v2 · Mon' },
  { folder: true, name: 'Interviews', meta: '22 items · Nov 28' },
] as const;

/** A file browser's grid at each tile size, folders and files mixed. A folder is a bare tile with a large glyph and no card, a file with no picture shows a Thumb whose glyph follows the frame, and one file has its picture. Each folder's name sits on the same line as its neighbours' across a row. */
export const Folders: Story = {
  render: () => (
    <div style={{ display: 'grid', gridTemplateColumns: 'max-content 688px', gap: 12 }}>
      {SIZES.map(({ size, name }) => (
        <Fragment key={size}>
          <Text tone="muted" size="small">
            {name}
          </Text>
          <TileGrid size={size} aria-label={`${name} folders and files`}>
            {BROWSE.slice(0, size === 'sm' ? 8 : size === 'md' ? 6 : 4).map((item, at) => (
              <Tile
                key={item.name}
                bare={item.folder}
                thumbnail={
                  item.folder ? undefined : (
                    <Thumb
                      src={at === 1 ? PAGES[0] : undefined}
                      alt=""
                      size="fill"
                      fallback={<Icon name="file-text" />}
                    />
                  )
                }
                glyph={<Icon name={item.folder ? 'folder' : 'file-text'} />}
                name={item.name}
                meta={item.meta}
              />
            ))}
          </TileGrid>
        </Fragment>
      ))}
    </div>
  ),
  parameters: { controls: { disable: true } },
};

/** A grid with selection, as a table's rows select: a click selects one tile, Cmd or Ctrl adds or drops one, Shift selects a range. The tiles are one tab stop; Left and Right step in reading order, Up and Down move a row in the columns shown, Home and End go to the ends, and the selection follows. Shift extends it, Cmd or Ctrl moves focus alone, Space toggles a tile, Cmd or Ctrl A selects them all, Escape clears them, and Enter or a double click opens a tile. Typing a name jumps to the next tile whose name starts with it. Narrow the window and Up and Down follow the new columns. Each tile's menu opens from its actions button, a right-click, or Shift+F10 and the ContextMenu key on the focused tile. */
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

const FRAMED = Array.from({ length: 12 }, (_, i) => `Sketch ${i + 1}`);

function FramedTiles() {
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set(['Sketch 12']));
  return (
    <div className="specimen-well specimen-well-fluid">
      <TileGrid
        aria-label="Sketches"
        selection={{ tiles: FRAMED, selected, onSelectedChange: setSelected, frame: true }}
      >
        {FRAMED.map((name) => (
          <Tile
            key={name}
            value={name}
            thumbnail={thumbnail}
            name={name}
            meta="v1 · 2h ago"
            actions={<IconButton icon="dots" size="sm" label={`Actions for ${name}`} />}
          />
        ))}
      </TileGrid>
    </div>
  );
}

/** A grid with selection and frame. Drag the mouse from a tile or from the space between them and a frame selects every tile whose box it touches, as it moves. Shift adds to the selection, Cmd or Ctrl toggles against it, and Escape puts it back. A plain drag from a selected tile draws no frame, and a click on blank space clears the selection. */
export const FrameSelection: Story = {
  render: () => <FramedTiles />,
  parameters: { controls: { disable: true } },
};

/** The frame held mid-drag from the second tile to the sixth, for its look over the tiles it selects and the gaps between them. */
export const FrameSelectionDragging: Story = {
  render: () => <FramedTiles />,
  parameters: { controls: { disable: true } },
  play: ({ canvasElement }) => {
    const frames = canvasElement.querySelectorAll('.os-tile .os-tile-frame');
    if (frames[1] && frames[5]) holdFrame(frames[1], frames[5]);
  },
};

const MOVABLE = ['Research', 'Interviews', 'Roadmap', 'Pricing', 'Launch notes', 'Personas'];
const CARRIED = 'application/x-names';

function MovableTiles() {
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set(['Roadmap']));
  const [moved, setMoved] = useState('Nothing moved yet.');
  const folder = (name: string) => name === 'Research' || name === 'Interviews';
  return (
    <div className="specimen-well specimen-well-fluid">
      <TileGrid
        aria-label="Files"
        selection={{
          tiles: MOVABLE,
          selected,
          onSelectedChange: setSelected,
          frame: true,
          drag: { data: (values) => ({ [CARRIED]: JSON.stringify([...values]) }) },
          drop: {
            accepts: (value, types) => folder(value) && types.includes(CARRIED),
            onDrop: (value, data) =>
              setMoved(`Moved ${JSON.parse(data.getData(CARRIED)).join(', ')} to ${value}.`),
          },
        }}
      >
        {MOVABLE.map((name) => (
          <Tile
            key={name}
            value={name}
            bare={folder(name)}
            thumbnail={folder(name) ? undefined : thumbnail}
            glyph={<Icon name={folder(name) ? 'folder' : 'file-text'} />}
            name={name}
            meta={folder(name) ? 'Folder' : 'v1 · 2h ago'}
          />
        ))}
      </TileGrid>
      <Text tone="muted" size="small" role="status">
        {moved}
      </Text>
    </div>
  );
}

/** A grid with selection, frame, drag and drop. Press on a selected tile and move to drag the whole selection, or press on the name or picture of an unselected tile to select it and drag it. The folder tiles take what is dragged and show the focus ring and the selected fill while it is over them. Dragged tiles dim, and the drag image is one chip with the name, or the count. A press elsewhere on an unselected tile still draws the frame. */
export const DragToFolder: Story = {
  render: () => <MovableTiles />,
  parameters: { controls: { disable: true } },
};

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

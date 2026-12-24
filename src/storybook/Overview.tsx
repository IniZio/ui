import { DocsContext, Unstyled } from '@storybook/addon-docs/blocks';
import type { Meta } from '@storybook/react-vite';
import { useContext, useEffect, useRef, useState, type MouseEvent } from 'react';
import { NAVIGATE_URL } from 'storybook/internal/core-events';
import { storyNameFromExport, toId } from 'storybook/internal/csf';
import { applyLook, SCHEMES, setLook, THEMES, useLook } from '../../.storybook/look';
import { GroupHeader } from '../components/GroupHeader';
import { PageHead } from '../components/PageHead';
import { SearchSelect } from '../components/SearchSelect';
import { Select } from '../components/Select';
import { Stage, StageSheet } from '../components/Stage';
import { Table, TableCell, TableRow, TableTitle } from '../components/Table';
import { Tabs, TabsList, TabsTab } from '../components/Tabs';
import { Text } from '../components/Text';
import { COMPONENTS, FOUNDATIONS, SCREENS } from './registry';
import * as Dashboard from './screens/Dashboard.stories';
import * as Inbox from './screens/Inbox.stories';
import * as RunDetail from './screens/RunDetail.stories';
import * as Runs from './screens/Runs.stories';
import './overview.css';

const REPO = 'https://github.com/IniZio/ui';

function screen<T extends { default: Meta }>(file: T, story: Exclude<keyof T, 'default'> & string) {
  const title = file.default.title ?? '';
  return { id: toId(title, storyNameFromExport(story)), name: title.split('/').at(-1) ?? title };
}

const LIVE = [
  screen(Runs, 'Table'),
  screen(Inbox, 'Home'),
  screen(RunDetail, 'Default'),
  screen(Dashboard, 'Overview'),
];

const ITEMS = COMPONENTS.flatMap(({ name: group, entries }) =>
  entries.map(({ id, name }) => ({ value: id, label: name, note: group })),
);

const COLUMNS = [{ width: 200 }, {}];

const pagePath = (id: string) => `?path=/${/-docs$/.test(id) ? 'docs' : 'story'}/${id}`;

/** Opens a page in the Storybook around this one, which keeps the toolbar's theme. */
function useOpen() {
  const { channel } = useContext(DocsContext);
  return (id: string) => channel.emit(NAVIGATE_URL, pagePath(id));
}

/** Props for a link to a page of this Storybook. A plain click stays in this Storybook; the href serves a new tab. */
function useDocsLink() {
  const open = useOpen();
  return (id: string) => ({
    href: `./${pagePath(id)}`,
    target: '_top',
    onClick: (event: MouseEvent<HTMLElement>) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || window.parent === window) return;
      event.preventDefault();
      open(id);
    },
  });
}

/** One product screen, live in its own window so it lays out for its own width. */
function LiveScreen({ id, name }: { id: string; name: string }) {
  const look = useLook();
  const frame = useRef<HTMLIFrameElement>(null);
  const [src] = useState(
    `./iframe.html?id=${id}&viewMode=story&globals=theme:${look.theme};scheme:${look.scheme}`,
  );
  useEffect(() => {
    const root = frame.current?.contentDocument?.documentElement;
    if (root) applyLook(look, root);
  }, [look]);
  return <iframe ref={frame} src={src} title={`${name} screen`} className="overview-screen" />;
}

function Screens() {
  const look = useLook();
  const [id, setId] = useState(LIVE[0]?.id);
  const shown = LIVE.find((s) => s.id === id);
  return (
    <section className="overview-block" aria-label="Product screens">
      <div className="overview-bar">
        <Tabs variant="segmented" value={id} onValueChange={setId}>
          <TabsList label="Screen">
            {LIVE.map((s) => (
              <TabsTab key={s.id} value={s.id}>
                {s.name}
              </TabsTab>
            ))}
          </TabsList>
        </Tabs>
        <div className="overview-look">
          <Select
            aria-label="Theme"
            value={look.theme}
            onChange={(event) => setLook({ theme: event.currentTarget.value })}
          >
            {THEMES.map((theme) => (
              <option key={theme}>{theme}</option>
            ))}
          </Select>
          <Select
            aria-label="Scheme"
            value={look.scheme}
            onChange={(event) => setLook({ scheme: event.currentTarget.value })}
          >
            {SCHEMES.map((scheme) => (
              <option key={scheme}>{scheme}</option>
            ))}
          </Select>
        </div>
      </div>
      <Stage measure="fill" className="overview-stage">
        <StageSheet>{shown && <LiveScreen key={shown.id} {...shown} />}</StageSheet>
      </Stage>
    </section>
  );
}

function ComponentIndex() {
  const link = useDocsLink();
  return (
    <Table aria-label="Components" phone="list" rows="lined" columns={COLUMNS}>
      <thead>
        <tr>
          <TableCell header>Component</TableCell>
          <TableCell header>What it is</TableCell>
        </tr>
      </thead>
      {COMPONENTS.map(({ name: group, entries }) => (
        <tbody key={group}>
          <GroupHeader
            as="row"
            colSpan={2}
            collapsible={false}
            name={group}
            count={entries.length}
          />
          {entries.map(({ id, name, summary }) => (
            <TableRow key={id}>
              <TableCell part="title">
                <TableTitle {...link(id)} covers="row" strong>
                  {name}
                </TableTitle>
              </TableCell>
              <TableCell part="line" kind="muted" truncate>
                {summary}
              </TableCell>
            </TableRow>
          ))}
        </tbody>
      ))}
    </Table>
  );
}

/** The first page of the Storybook: live product screens, then every component. */
export function Overview() {
  const link = useDocsLink();
  const open = useOpen();
  return (
    <Unstyled>
      <div className="overview">
        <PageHead
          title="@iniz/ui"
          actions={
            <SearchSelect
              label="Go to a component"
              placeholder="Go to a component"
              searchPlaceholder="Component name"
              empty="No component has that name."
              items={ITEMS}
              value={null}
              onValueChange={open}
            />
          }
        />
        <Text as="p" tone="muted" className="overview-lead">
          {ITEMS.length} components for React. All but DataTable also work in plain HTML. The
          screens below use nothing else. A product sets its look in one theme file. Switch between
          the test themes with the menus above the screen, or in the toolbar.
        </Text>
        <Screens />
        <nav aria-label="Foundations" className="overview-links">
          <Text weight="strong">Foundations</Text>
          {FOUNDATIONS.map(({ id, name }) => (
            <a key={id} {...link(id)}>
              {name}
            </a>
          ))}
        </nav>
        <nav aria-label="Screens" className="overview-links">
          <Text weight="strong">Screens</Text>
          {SCREENS.map(({ id, name }) => (
            <a key={id} {...link(id)}>
              {name}
            </a>
          ))}
        </nav>
        <nav aria-label="Repository" className="overview-links">
          <Text weight="strong">Repository</Text>
          <a href={`${REPO}#install`}>Install</a>
          <a href={`${REPO}/blob/main/docs/using.md`}>Using the package</a>
          <a href={`${REPO}/blob/main/docs/design-language.md`}>Design language</a>
          <a href={`${REPO}/blob/main/docs/adding-a-component.md`}>Adding a component</a>
          <a href={`${REPO}/releases`}>Releases</a>
        </nav>
        <ComponentIndex />
      </div>
    </Unstyled>
  );
}

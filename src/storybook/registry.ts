import type { Meta } from '@storybook/react-vite';
import { storyNameFromExport, toId } from 'storybook/internal/csf';
import preview from '../../.storybook/preview';

type Documented = { __docgenInfo?: { description?: string } };
/** Storybook's compiler adds the order the stories are written in. A module lists its exports by name. */
type StoryFile = { default: Meta; __namedExportsOrder?: string[] };
type Order = readonly (string | Order)[];

export type Entry = { id: string; name: string; summary: string };
export type Group = { name: string; entries: Entry[] };

const ORDER = preview.parameters?.options.storySort.order as Order;

/** The names a sidebar root lists in order, from the story sort in preview.tsx. */
function sorted(root: string, names: Iterable<string>) {
  const listed = ORDER[ORDER.indexOf(root) + 1];
  const rank = (name: string) => {
    const at = Array.isArray(listed) ? listed.indexOf(name) : -1;
    return at < 0 ? Infinity : at;
  };
  return [...names].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
}

const docsId = (title: string) => toId(title, 'docs');
/** The first sentence of a doc comment, and the second when the first alone says little. */
function summaryOf(text: string) {
  const [first = '', second = ''] = text.replaceAll('`', '').split(/(?<=\.)\s+/);
  return first.length < 40 ? `${first} ${second}`.trim() : first;
}

/** A page's own description, or else the doc comment of the component it shows. */
function describe({ parameters, component }: Meta) {
  const { __docgenInfo: docs } = (component ?? {}) as Documented;
  return String(parameters?.docs?.description?.component ?? docs?.description ?? '');
}

const files = Object.values(
  import.meta.glob<StoryFile>('../components/*/*.stories.tsx', { eager: true }),
);

const byGroup = new Map<string, Entry[]>();
const seen = new Set<Meta['component']>();
for (const { default: meta } of files) {
  // A second page about one component is an example of it, not another component.
  if (seen.has(meta.component)) continue;
  seen.add(meta.component);
  const [, group = '', name = ''] = (meta.title ?? '').split('/');
  const entry = { id: docsId(meta.title ?? ''), name, summary: summaryOf(describe(meta)) };
  byGroup.set(group, [...(byGroup.get(group) ?? []), entry]);
}

/** Every component with a story, in the sidebar's groups. The summary is the component's own doc comment. */
export const COMPONENTS: Group[] = sorted('Base Components', byGroup.keys()).map((name) => ({
  name,
  entries: (byGroup.get(name) ?? []).sort((a, b) => a.name.localeCompare(b.name)),
}));

/** The token pages, by file name. */
export const FOUNDATIONS = sorted(
  'Foundations',
  Object.keys(import.meta.glob('./*.mdx')).map((path) => path.slice(2, -'.mdx'.length)),
)
  .filter((name) => name !== 'Overview')
  .map((name) => ({ id: docsId(`Foundations/${name}`), name }));

/** The product screens, each by its first story. A screen has no docs page. */
export const SCREENS = Object.values(
  import.meta.glob<StoryFile>('./screens/*.stories.tsx', { eager: true }),
).map(({ default: meta, __namedExportsOrder: [first = ''] = [] }) => {
  const title = meta.title ?? '';
  return { id: toId(title, storyNameFromExport(first)), name: title.split('/').at(-1) ?? title };
});

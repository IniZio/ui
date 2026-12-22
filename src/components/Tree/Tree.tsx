import {
  useState,
  type ComponentProps,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { flushSync } from 'react-dom';
import { fold } from '../../behaviour/fold';
import { TREE_ITEM, rowOf, treeKey, visibleItems } from '../../behaviour/tree';
import { cx } from '../../cx';
import type { Dataset } from '../../dataset';
import { Icon, type GlyphName } from '../Icon';
import s from './Tree.module.css';

/** One row of a Tree. With children, even none, it is a branch that opens and closes. */
export type TreeNode = {
  /** Names the node in expanded, selected and the callbacks. Unique in the tree. */
  value: string;
  /** The row's text. A long one ends in an ellipsis. */
  label: ReactNode;
  /** A glyph before the label, such as folder or file-text. */
  glyph?: GlyphName;
  /** The nodes under this one, in order. */
  children?: TreeNode[];
} & Dataset;

export type TreeProps = Omit<ComponentProps<'ul'>, 'children' | 'aria-label'> & {
  /** The accessible name of the tree, such as "Files". */
  'aria-label': string;
  /** The top-level nodes, in order. */
  nodes: TreeNode[];
  /** The values of the open branches, when the caller holds the state. Pair it with onExpandedChange. */
  expanded?: string[];
  /** The open branches at first, when the Tree holds the state. */
  defaultExpanded?: string[];
  /** Called with the next open branches when a branch opens or closes. */
  onExpandedChange?: (expanded: string[]) => void;
  /** The value of the selected node, when the caller holds it. */
  selected?: string;
  /** Called with the value a click or Space selects. On a branch they also open or close it. */
  onSelectedChange?: (value: string) => void;
  /** Called with the value of a node on a double click, or of a leaf on Enter, such as to open a file. */
  onActivate?: (value: string) => void;
};

type Shared = { open: Set<string>; selected: string | undefined; stop: string | undefined };

/** The values of the rows that show, in order. */
const shown = (nodes: TreeNode[], open: Set<string>): string[] =>
  nodes.flatMap((node) => [
    node.value,
    ...(node.children && open.has(node.value) ? shown(node.children, open) : []),
  ]);

function Item({
  node,
  level,
  size,
  at,
  shared,
}: {
  node: TreeNode;
  level: number;
  size: number;
  at: number;
  shared: Shared;
}) {
  const { value, label, glyph, children, ...data } = node;
  const open = children !== undefined && shared.open.has(value);
  return (
    <li
      {...data}
      role="treeitem"
      className={s.item}
      aria-level={level}
      aria-setsize={size}
      aria-posinset={at}
      aria-expanded={children ? open : undefined}
      aria-selected={value === shared.selected}
      tabIndex={value === shared.stop ? 0 : -1}
      data-value={value}
    >
      <div className={s.row}>
        <span className={s.chevron} aria-hidden="true">
          {children && <Icon name="chevron-down" />}
        </span>
        {glyph && <Icon name={glyph} />}
        <span className={s.text}>{label}</span>
      </div>
      {children && (
        <ul role="group" className={s.group} hidden={!open}>
          {children.map((child, i) => (
            <Item
              key={child.value}
              node={child}
              level={level + 1}
              size={children.length}
              at={i + 1}
              shared={shared}
            />
          ))}
        </ul>
      )}
    </li>
  );
}

/** A file or folder tree, the WAI-ARIA tree pattern: one tab stop, arrows over the visible rows, Right and Left to open and close, type-ahead, a click or Space to select and open or close a branch, Enter to open or close a branch, and Enter on a leaf or a double click to activate. */
export function Tree({
  nodes,
  expanded: held,
  defaultExpanded = [],
  onExpandedChange,
  selected: heldSelected,
  onSelectedChange,
  onActivate,
  className,
  onClick,
  onKeyDown,
  ...rest
}: TreeProps) {
  const [own, setOwn] = useState(defaultExpanded);
  const [ownSelected, setOwnSelected] = useState<string>();
  const [active, setActive] = useState<string>();
  const expanded = held ?? own;
  const open = new Set(expanded);
  const selected = heldSelected ?? ownSelected;
  const rows = shown(nodes, open);
  const stop = [active, selected].find((v) => v !== undefined && rows.includes(v)) ?? rows[0];

  const toggle = (value: string, next: boolean) => {
    const list = next ? [...expanded, value] : expanded.filter((v) => v !== value);
    if (held === undefined) setOwn(list);
    onExpandedChange?.(list);
  };
  /** Opens or closes the branch of item at once, tweening its group's height after a pointer press. */
  const foldTo = (item: HTMLElement, value: string, next: boolean, pointer = false) => {
    const group = item.querySelector<HTMLElement>(':scope > [role="group"]');
    const flip = () => flushSync(() => toggle(value, next));
    if (group) fold(group, flip, pointer);
    else flip();
  };
  const select = (value: string) => {
    if (heldSelected === undefined) setOwnSelected(value);
    if (value !== selected) onSelectedChange?.(value);
  };
  const itemOf = (event: MouseEvent | KeyboardEvent) => {
    const item = (event.target as Element).closest<HTMLElement>(TREE_ITEM);
    return item && event.currentTarget.contains(item) ? item : null;
  };

  const click = (event: MouseEvent<HTMLUListElement>) => {
    onClick?.(event);
    const item = itemOf(event);
    const value = item?.dataset.value;
    if (!item || value === undefined || event.defaultPrevented) return;
    setActive(value);
    const chevron = (event.target as Element).closest(`.${s.chevron}`);
    const branch = item.hasAttribute('aria-expanded');
    const pointer = event.detail > 0;
    if (chevron && branch) return foldTo(item, value, !open.has(value), pointer);
    if (event.detail === 2) return onActivate?.(value);
    select(value);
    if (branch) foldTo(item, value, !open.has(value), pointer);
  };
  const keyDown = (event: KeyboardEvent<HTMLUListElement>) => {
    onKeyDown?.(event);
    const item = itemOf(event);
    const value = item?.dataset.value;
    if (!item || value === undefined || event.defaultPrevented || event.target !== item) return;
    const items = visibleItems(event.currentTarget);
    const action = treeKey(event, items.map(rowOf), items.indexOf(item));
    if (!action) return;
    event.preventDefault();
    if (action.type === 'expand') return foldTo(item, value, true);
    if (action.type === 'collapse') return foldTo(item, value, false);
    if (action.type === 'toggle') return foldTo(item, value, !open.has(value));
    if (action.type === 'select') {
      select(value);
      if (action.toggle) foldTo(item, value, !open.has(value));
      return;
    }
    if (action.type === 'activate') return onActivate?.(value);
    const to = items[action.to];
    if (!to) return;
    to.focus();
    setActive(to.dataset.value);
  };

  const shared = { open, selected, stop };
  return (
    <ul {...rest} role="tree" className={cx(s.root, className)} onClick={click} onKeyDown={keyDown}>
      {nodes.map((node, i) => (
        <Item
          key={node.value}
          node={node}
          level={1}
          size={nodes.length}
          at={i + 1}
          shared={shared}
        />
      ))}
    </ul>
  );
}

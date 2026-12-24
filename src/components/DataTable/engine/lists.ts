import type { DataGroup, GroupValue } from './types.ts';

/** One answer to one range of a list, or the wait for it. */
export type Block<R> = {
  start: number;
  status: 'loading' | 'ready' | 'failed';
  /** The block still shows, and is asked for again when it comes into view. */
  stale: boolean;
  rows: readonly R[];
  groups: readonly DataGroup[];
  error?: Error;
  /** Ends the request that will replace what the block holds. */
  abort?: AbortController;
  places?: ReadonlyMap<string, number>;
};

/** The rows or groups that sit under one group, under one tree row, or at the top. */
export type List<R> = {
  key: string;
  kind: 'rows' | 'groups';
  level: number;
  path: readonly GroupValue[];
  parent: string | undefined;
  /** How many items the list shows room for. It is a guess until the first answer. */
  count: number;
  known: boolean;
  /** Blocks by the place of their first item. */
  blocks: Map<number, Block<R>>;
};

/** The key of a group: the values of the groups it sits in and its own. */
export const pathKey = (path: readonly GroupValue[]) => JSON.stringify(path);

export const emptyBlock = <R>(start: number): Block<R> => ({
  start,
  status: 'loading',
  stale: false,
  rows: [],
  groups: [],
});

/** Where each item of a block sits, by key. It is made once for each answer, when something asks. */
export function placesIn<R>(
  list: List<R>,
  block: Block<R>,
  rowId: (row: R) => string,
): ReadonlyMap<string, number> {
  block.places ??= new Map(
    list.kind === 'rows'
      ? block.rows.map((row, at) => [rowId(row), at])
      : block.groups.map((group, at) => [pathKey([...list.path, group.value]), at]),
  );
  return block.places;
}

/** The place in a list of the item with a key, when it is loaded. */
export function placeOf<R>(
  list: List<R>,
  key: string,
  rowId: (row: R) => string,
): number | undefined {
  for (const block of list.blocks.values()) {
    const at = placesIn(list, block, rowId).get(key);
    if (at !== undefined) return block.start + at;
  }
  return undefined;
}

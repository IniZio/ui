import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';

/** The class, token and knob names of a public-api.lock. */
export const lockNames = (lock) =>
  new Set(
    lock
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.startsWith('os-') || line.startsWith('--')),
  );

/** Names in backticks under the "### Removed" heading of the "## [Unreleased]" section. */
export function unreleasedRemovals(changelog) {
  const unreleased = changelog.split(/^## /m).find((section) => section.startsWith('[Unreleased]'));
  if (unreleased === undefined) return new Set();
  const removed = unreleased.split(/^### /m).find((part) => part.startsWith('Removed'));
  if (removed === undefined) return new Set();
  return new Set([...removed.matchAll(/`([^`]+)`/g)].map((m) => m[1]));
}

/** Public names the last release had, the current lock lacks, and the changelog does not name. */
export function silentRemovals({ released, current, changelog }) {
  const now = lockNames(current);
  const named = unreleasedRemovals(changelog);
  return [...lockNames(released)].filter((name) => !now.has(name) && !named.has(name));
}

/** The newest v* tag reachable from HEAD, or throws with what to do. */
export function lastRelease(root) {
  const tags = execFileSync(
    'git',
    ['tag', '--merged', 'HEAD', '--list', 'v*', '--sort=-v:refname'],
    {
      cwd: root,
      encoding: 'utf8',
    },
  )
    .split('\n')
    .filter(Boolean);
  if (tags.length === 0)
    throw new Error('no v* release tag reachable from HEAD: fetch the tags (fetch-depth: 0)');
  return tags[0];
}

export async function checkChangelog(root) {
  const tag = lastRelease(root);
  const released = execFileSync('git', ['show', `${tag}:public-api.lock`], {
    cwd: root,
    encoding: 'utf8',
  });
  const [current, changelog] = await Promise.all([
    readFile(root + 'public-api.lock', 'utf8'),
    readFile(root + 'CHANGELOG.md', 'utf8'),
  ]);
  return { tag, silent: silentRemovals({ released, current, changelog }) };
}

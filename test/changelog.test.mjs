import assert from 'node:assert/strict';
import { test } from 'node:test';
import { URL, fileURLToPath } from 'node:url';
import { checkChangelog, silentRemovals } from '../scripts/check-changelog.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));

test('no public name of the last release disappears without a Removed line in Unreleased', async () => {
  const { tag, silent } = await checkChangelog(root);
  assert.deepEqual(silent, [], `removed since ${tag} and not under ### Removed in [Unreleased]`);
});

const released =
  '[classes]\nos-card\n[tokens]\n--os-rule\n--os-text\n[knobs]\n--k-accent\n--k-hue\n';
const current = '[classes]\n[tokens]\n--os-text\n[knobs]\n--k-hue\n';

test('a removed class, token or knob with no changelog line is caught', () => {
  const changelog = '# Changelog\n\n## [Unreleased]\n\n### Fixed\n\n- Something.\n';
  assert.deepEqual(silentRemovals({ released, current, changelog }), [
    'os-card',
    '--os-rule',
    '--k-accent',
  ]);
});

test('a name counts only under Removed in Unreleased, not in an older release', () => {
  const changelog = [
    '# Changelog',
    '## [Unreleased]',
    '### Removed',
    '- `--k-accent`: set `--k-accent-hue`.',
    '- `os-card`: use Panel.',
    '### Changed',
    '- `--os-rule` looks different.',
    '## [0.1.0]',
    '### Removed',
    '- `--os-rule`.',
  ].join('\n');
  assert.deepEqual(silentRemovals({ released, current, changelog }), ['--os-rule']);
});

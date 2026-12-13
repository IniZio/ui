import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as React from 'react';
import { NARROW, useMedia } from '../src/narrow.ts';

const internals = React.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;

function runHook(query) {
  const previous = internals.H;
  let unsubscribe;
  internals.H = {
    useCallback: (fn) => fn,
    useSyncExternalStore: (subscribe, getSnapshot) => {
      unsubscribe = subscribe(() => {});
      return getSnapshot();
    },
  };
  try {
    const value = useMedia(query);
    unsubscribe();
    return value;
  } finally {
    internals.H = previous;
  }
}

test('useMedia is false when matchMedia is not a function', () => {
  const had = Object.hasOwn(globalThis, 'matchMedia');
  const saved = globalThis.matchMedia;
  delete globalThis.matchMedia;
  try {
    assert.equal(runHook(NARROW), false);
  } finally {
    if (had) globalThis.matchMedia = saved;
  }
});

test('useMedia reads matchMedia when it exists', () => {
  const saved = globalThis.matchMedia;
  globalThis.matchMedia = () => ({
    matches: true,
    addEventListener() {},
    removeEventListener() {},
  });
  try {
    assert.equal(runHook(NARROW), true);
  } finally {
    if (saved === undefined) delete globalThis.matchMedia;
    else globalThis.matchMedia = saved;
  }
});

import { useSyncExternalStore } from 'react';
import { GLOBALS_UPDATED, SET_GLOBALS, UPDATE_GLOBALS } from 'storybook/internal/core-events';
import { addons } from 'storybook/preview-api';
import type { Globals } from 'storybook/internal/types';

export const THEMES = ['default', 'review', 'host', 'moor', 'authgear', 'workflow'] as const;
export const SCHEMES = ['light', 'dark'] as const;

export type Look = { theme: string; scheme: string };

/** Sets a theme and scheme on a document, as a product does. */
export function applyLook({ theme, scheme }: Look, root = document.documentElement) {
  if (theme === 'default') root.removeAttribute('data-theme');
  else root.setAttribute('data-theme', theme);
  root.setAttribute('data-scheme', scheme);
}

let look: Look = { theme: 'default', scheme: 'light' };
const listeners = new Set<() => void>();
const channel = addons.getChannel();

/* A docs page without a story runs no decorator, so the toolbar reaches it through the channel. */
const receive = ({ globals }: { globals: Globals }) => {
  look = { theme: String(globals.theme), scheme: String(globals.scheme) };
  applyLook(look);
  listeners.forEach((listener) => listener());
};
channel.on(SET_GLOBALS, receive);
channel.on(GLOBALS_UPDATED, receive);

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** The theme and scheme the toolbar shows now. */
export const useLook = () => useSyncExternalStore(subscribe, () => look);

/** Changes the toolbar's theme or scheme, and with it every open page. */
export const setLook = (globals: Partial<Look>) => channel.emit(UPDATE_GLOBALS, { globals });

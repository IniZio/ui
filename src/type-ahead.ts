/** A pause this long ends a word. */
export const WORD_MS = 700;

/** The letters typed so far, and when the last one came, in the clock of the event's timeStamp. */
export type Word = { text: string; at: number };

/** The parts of a key event the word depends on. */
export type TypedKey = {
  key: string;
  metaKey: boolean;
  ctrlKey: boolean;
  altKey: boolean;
  isComposing?: boolean;
};

const ENDS = new Set(['Escape', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End']);

/** Whether the key ends the word: Escape, an arrow, Home and End. */
export const endsWord = (key: string): boolean => ENDS.has(key);

/**
 * The word after a key, or undefined when the key is not type-ahead's: a key with Cmd, Ctrl or Alt held,
 * one that is not a single character, and a Space that starts a word, since Space keeps its own meaning
 * until a word has started. A key within WORD_MS of the last one extends the word, and a later one starts a new.
 */
export function typed(word: Word | undefined, event: TypedKey, now: number): Word | undefined {
  if (event.metaKey || event.ctrlKey || event.altKey || event.isComposing) return undefined;
  if ([...event.key].length !== 1) return undefined;
  const live = word !== undefined && now - word.at <= WORD_MS;
  if (event.key === ' ' && !live) return undefined;
  return { text: (live ? word.text : '') + event.key, at: now };
}

const same = (chars: string[]) => chars.length > 1 && chars.every((char) => char === chars[0]);

const startsWith = (title: string, prefix: string) =>
  title.trimStart().toLowerCase().startsWith(prefix);

/**
 * The index of the item whose title starts with the word, case apart and leading whitespace ignored, or
 * undefined when none does. A word of one letter searches from the item after at and wraps, so the
 * current item comes last. A longer word searches from at itself, so it stays on an item that still
 * matches. One letter typed again and again cycles through the items that start with it.
 */
export function nextMatch(titles: readonly string[], at: number, text: string): number | undefined {
  const chars = [...text.toLowerCase()];
  const cycle = same(chars);
  const prefix = cycle ? (chars[0] ?? '') : chars.join('');
  const from = Math.max(chars.length === 1 || cycle ? at + 1 : at, 0);
  for (let i = 0; i < titles.length; i += 1) {
    const index = (from + i) % titles.length;
    if (startsWith(titles[index] ?? '', prefix)) return index;
  }
  return undefined;
}

/** What a key did: the word it leaves, and the item it moves to, undefined when none matches. */
export type TypeAheadStep = { word: Word; to: number | undefined };

/** A key's effect on the word and on the current item, or undefined when the key is not type-ahead's. */
export function typeAhead(
  word: Word | undefined,
  event: TypedKey,
  now: number,
  titles: () => readonly string[],
  at: number,
): TypeAheadStep | undefined {
  const next = typed(word, event, now);
  return next && { word: next, to: nextMatch(titles(), at, next.text) };
}

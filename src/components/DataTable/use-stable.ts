import { useRef, useState } from 'react';

type Handlers = Record<string, (...args: never[]) => void>;

/** The same functions on every render, each calling the newest one, so a row that did not change is not drawn again. */
export function useStable<T extends Handlers>(handlers: T): T {
  const latest = useRef(handlers);
  latest.current = handlers;
  const [stable] = useState(() => {
    const calls: Handlers = {};
    for (const name of Object.keys(handlers))
      calls[name] = (...args) => (latest.current[name] as Handlers[string])(...args);
    return calls as T;
  });
  return stable;
}

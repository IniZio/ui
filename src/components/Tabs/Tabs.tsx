import { Tabs as BaseTabs } from '@base-ui/react/tabs';
import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from 'react';
import { attachRef } from '../../attach-ref';
import { slideFill } from '../../behaviour/tabs';
import { cx } from '../../cx';
import { useMoves } from '../../motion';
import s from './Tabs.module.css';

export type TabsProps = Omit<ComponentProps<'div'>, 'defaultValue' | 'onChange'> & {
  /** Value of the selected tab, when the parent holds the state. */
  value?: string;
  /** Value of the tab selected first, when the Tabs hold the state. */
  defaultValue?: string;
  /** Called with the value of the tab the user selected. */
  onValueChange?: (value: string) => void;
  /** Underline tabs, or a segmented control of a few short choices. */
  variant?: 'underline' | 'segmented';
  /** Stretches the list to the width of its container and shares it equally among the tabs. `'narrow'` does so below 640px wide only, so a control that sits inline on a wide screen spans the row on a phone. */
  fill?: boolean | 'narrow';
  /** Height of the segmented control: `md` is the control height, `sm` the small control height, and `xs` a 20px control with 11px text for a StatusBar. Each segment of `xs` keeps a 24px tall hit area. The underline variant ignores it. */
  size?: 'md' | 'sm' | 'xs';
};

const SELECTED = '[role="tablist"] > [aria-selected="true"]';

/** Groups a TabsList with its TabsPanels and keeps track of the selected tab. Built on Base UI. */
export function Tabs({
  value,
  defaultValue,
  onValueChange,
  variant = 'underline',
  fill = false,
  size = 'md',
  className,
  onPointerDownCapture,
  ref,
  ...rest
}: TabsProps) {
  const [chosen, setChosen] = useState(defaultValue);
  const moves = useMoves(value ?? chosen, onPointerDownCapture);
  const root = useRef<HTMLDivElement | null>(null);
  const was = useRef<Element | null>(null);
  const hold = useCallback(
    (element: HTMLDivElement | null) => {
      root.current = element;
      return element ? attachRef(ref, element) : undefined;
    },
    [ref],
  );
  useLayoutEffect(() => {
    const now = root.current?.querySelector(SELECTED) ?? null;
    slideFill(was.current, now);
    was.current = now;
  });
  return (
    <BaseTabs.Root
      {...rest}
      {...moves}
      ref={hold}
      data-variant={variant}
      data-size={size === 'md' ? undefined : size}
      data-fill={fill === 'narrow' ? 'narrow' : fill ? '' : undefined}
      value={value}
      defaultValue={defaultValue}
      onValueChange={(next) => {
        setChosen(String(next));
        onValueChange?.(String(next));
      }}
      className={cx(s.root, className)}
    />
  );
}

export type TabsListProps = Omit<ComponentProps<'div'>, 'aria-label'> & {
  /** Names the list of tabs for assistive technology. */
  label: string;
};

/** The row of tabs. Arrow keys, Home and End move between them. */
export function TabsList({ label, className, ...rest }: TabsListProps) {
  return <BaseTabs.List {...rest} aria-label={label} className={cx(s.list, className)} />;
}

export type TabsTabProps = Omit<ComponentProps<'button'>, 'value'> & {
  /** Matches the value of the TabsPanel this tab shows. */
  value: string;
  /** The tab label. Keep it to one or two words. */
  children: ReactNode;
  /** A figure beside the label, such as how many rows the tab holds. It reads muted, in tabular numerals. */
  count?: number | string;
  /** Blocks selection and takes the tab out of the arrow key order. */
  disabled?: boolean;
};

/** One tab. The selected tab reads in ink, with an underline or as a raised segment. */
export function TabsTab({ value, children, count, disabled, className, ...rest }: TabsTabProps) {
  return (
    <BaseTabs.Tab {...rest} value={value} disabled={disabled} className={cx(s.tab, className)}>
      {children}
      {count !== undefined && <span className={s.count}>{count}</span>}
    </BaseTabs.Tab>
  );
}

export type TabsPanelProps = Omit<ComponentProps<'div'>, 'defaultValue'> & {
  /** Matches the value of the TabsTab that shows this panel. */
  value: string;
};

/** The content of one tab. Only the selected panel is shown. */
export function TabsPanel({ value, className, ...rest }: TabsPanelProps) {
  return <BaseTabs.Panel {...rest} value={value} className={cx(s.panel, className)} />;
}

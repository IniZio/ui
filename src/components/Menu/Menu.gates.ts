import type { ComponentGates } from '../../../gates/density.ts';
import type { ByRole, KeyStep } from '../../../gates/overlay.ts';

const trigger: ByRole = { role: 'button', name: 'Run actions' };
const menu: ByRole = { role: 'menu', name: 'Run actions' };
const item = (name: string): ByRole => ({ role: 'menuitem', name });
const first = item('Rerun');
const second = item('Pause');
const last = item('Delete run');
const disabled = item('Publish');
const assign = item('Assign to');
const submenu: ByRole = { role: 'menu', name: 'Assign to' };
const radio = (name: string): ByRole => ({ role: 'menuitemradio', name });
const checkbox = (name: string): ByRole => ({ role: 'menuitemcheckbox', name });
const PAUSE = 700;
const OPEN_MENU = '.os-menu-popup:is(:popover-open, [data-open])';
/** The open top menu. The page also holds the run link's context menu, closed. */
const OPEN_TOP = `${OPEN_MENU}:not([data-submenu])`;
const run: ByRole = { role: 'link', name: 'Run 4182' };
const contextMenu: ByRole = { role: 'menu' };

/** At phone width the menu and its submenu are bottom sheets, one over the other. */
const phoneKeyboard: readonly KeyStep[] = [
  { name: 'opens on Enter', do: [{ focus: trigger }, { press: 'Enter' }], expect: { shown: menu } },
  { name: 'focus moves to the first item', expect: { focused: first } },
  {
    name: 'typeahead moves to the submenu item',
    do: [{ press: 'a' }],
    expect: { focused: assign },
  },
  {
    name: 'ArrowRight opens the submenu sheet on its first item',
    do: [{ press: 'ArrowRight' }],
    expect: { focused: radio('Sam Kade') },
  },
  { name: 'the submenu sheet is shown', expect: { shown: submenu } },
  {
    name: 'ArrowDown moves inside the submenu sheet',
    do: [{ press: 'ArrowDown' }],
    expect: { focused: radio('Ines Varga') },
  },
  {
    name: 'Escape closes only the submenu sheet',
    do: [{ press: 'Escape' }],
    expect: { focused: assign },
  },
  { name: 'the menu sheet stays after Escape', expect: { shown: menu } },
  {
    name: 'Enter opens the submenu sheet again',
    do: [{ press: 'Enter' }],
    expect: { focused: radio('Sam Kade') },
  },
  {
    name: 'a scrim tap closes only the submenu sheet',
    do: [{ tap: 'scrim' }],
    expect: { hidden: submenu },
  },
  { name: 'the menu sheet stays after the scrim tap', expect: { shown: menu } },
  { name: 'focus returns to the submenu item', expect: { focused: assign } },
  {
    name: 'ArrowUp still moves in the menu sheet',
    do: [{ press: 'ArrowUp' }],
    expect: { focused: item('Export logs') },
  },
  { name: 'Escape closes the menu sheet', do: [{ press: 'Escape' }], expect: { hidden: menu } },
  { name: 'focus returns to the trigger', expect: { focused: trigger } },
  { name: 'opens again on Enter', do: [{ press: 'Enter' }], expect: { focused: first } },
  {
    name: 'Tab closes rather than leave the sheet',
    do: [{ press: 'Tab' }],
    expect: { hidden: menu },
  },
  { name: 'focus returns after Tab', expect: { focused: trigger } },
  { name: 'opens before a scrim tap', do: [{ press: 'Enter' }], expect: { focused: first } },
  { name: 'a scrim tap closes the menu sheet', do: [{ tap: 'scrim' }], expect: { hidden: menu } },
  { name: 'focus returns after the scrim tap', expect: { focused: trigger } },
];

const keyboard: readonly KeyStep[] = [
  { name: 'opens on Enter', do: [{ focus: trigger }, { press: 'Enter' }], expect: { shown: menu } },
  { name: 'focus moves to the first item', expect: { focused: first } },
  {
    name: 'ArrowDown moves to the next item',
    do: [{ press: 'ArrowDown' }],
    expect: { focused: second },
  },
  {
    name: 'ArrowUp wraps to the last item',
    do: [{ press: 'ArrowUp' }, { press: 'ArrowUp' }],
    expect: { focused: last },
  },
  {
    name: 'ArrowDown wraps to the first item',
    do: [{ press: 'ArrowDown' }],
    expect: { focused: first },
  },
  { name: 'End moves to the last item', do: [{ press: 'End' }], expect: { focused: last } },
  { name: 'Home moves to the first item', do: [{ press: 'Home' }], expect: { focused: first } },
  {
    name: 'a disabled item takes focus',
    do: [{ press: 'End' }, { press: 'ArrowUp' }],
    expect: { focused: disabled },
  },
  {
    name: 'Enter on a disabled item keeps the menu open',
    do: [{ press: 'Enter' }],
    expect: { shown: menu },
  },
  { name: 'Escape closes', do: [{ press: 'Escape' }], expect: { hidden: menu } },
  { name: 'focus returns to the trigger', expect: { focused: trigger } },
  {
    name: 'ArrowDown on the trigger opens at the first item',
    do: [{ press: 'ArrowDown' }],
    expect: { focused: first },
  },
  { name: 'Escape closes again', do: [{ press: 'Escape' }], expect: { focused: trigger } },
  {
    name: 'ArrowUp on the trigger opens at the last item',
    do: [{ press: 'ArrowUp' }],
    expect: { focused: last },
  },
  {
    name: 'Enter on an item closes',
    do: [{ press: 'Home' }, { press: 'Enter' }],
    expect: { hidden: menu },
  },
  { name: 'focus returns after an item runs', expect: { focused: trigger } },
  { name: 'opens on Space', do: [{ press: ' ' }], expect: { focused: first } },
  { name: 'Space on an item closes', do: [{ press: ' ' }], expect: { hidden: menu } },
  { name: 'opens on Enter again', do: [{ press: 'Enter' }], expect: { focused: first } },
  { name: 'Tab closes', do: [{ press: 'Tab' }], expect: { hidden: menu } },
  { name: 'focus returns after Tab', expect: { focused: trigger } },
  { name: 'opens before an outside click', do: [{ press: 'Enter' }], expect: { focused: first } },
  { name: 'outside click closes', do: [{ click: 'outside' }], expect: { hidden: menu } },
  {
    name: 'opens again for the typeahead rows',
    do: [{ focus: trigger }, { press: 'Enter' }],
    expect: { focused: first },
  },
  {
    name: 'a letter moves focus to the next item that starts with it',
    do: [{ press: 'e' }],
    expect: { focused: item('Export logs') },
  },
  {
    name: 'after a pause another letter starts a new search',
    do: [{ wait: PAUSE }, { press: 'a' }],
    expect: { focused: assign },
  },
  {
    name: 'ArrowRight opens the submenu on its first item',
    do: [{ press: 'ArrowRight' }],
    expect: { focused: radio('Sam Kade') },
  },
  { name: 'the submenu is shown', expect: { shown: submenu } },
  {
    name: 'ArrowDown moves inside the submenu',
    do: [{ press: 'ArrowDown' }],
    expect: { focused: radio('Ines Varga') },
  },
  {
    name: 'ArrowLeft closes the submenu and returns focus to its item',
    do: [{ press: 'ArrowLeft' }],
    expect: { focused: assign },
  },
  { name: 'the submenu is hidden', expect: { hidden: submenu } },
  { name: 'the menu stays open', expect: { shown: menu } },
  {
    name: 'Enter on the item opens the submenu again',
    do: [{ press: 'Enter' }],
    expect: { focused: radio('Sam Kade') },
  },
  {
    name: 'Escape closes only the submenu',
    do: [{ press: 'Escape' }],
    expect: { focused: assign },
  },
  { name: 'the menu is still open', expect: { shown: menu } },
  {
    name: 'typeahead reaches a checkbox item',
    do: [{ wait: PAUSE }, { press: 's' }],
    expect: { focused: checkbox('Show passed') },
  },
  {
    name: 'Enter on a checkbox item keeps the menu open',
    do: [{ press: 'Enter' }],
    expect: { shown: menu },
  },
  {
    name: 'typeahead reaches a radio item',
    do: [{ wait: PAUSE }, { press: 'u' }],
    expect: { focused: radio('Updated Most recent first') },
  },
  {
    name: 'Space on a radio item keeps the menu open',
    do: [{ wait: PAUSE }, { press: ' ' }],
    expect: { shown: menu },
  },
  { name: 'Escape closes the menu', do: [{ press: 'Escape' }], expect: { hidden: menu } },
  { name: 'focus returns to the trigger once more', expect: { focused: trigger } },
  {
    name: 'Shift+F10 on the run link opens its context menu',
    do: [{ focus: run }, { press: 'Shift+F10' }],
    expect: { shown: contextMenu },
  },
  {
    name: 'ArrowDown moves to the first context item',
    do: [{ press: 'ArrowDown' }],
    expect: { focused: item('Open run') },
  },
  {
    name: 'Escape closes the context menu',
    do: [{ press: 'Escape' }],
    expect: { hidden: contextMenu },
  },
  { name: 'focus returns to the run link', expect: { focused: run } },
];

export default {
  density: [
    {
      name: 'Menu popup',
      selector: '.os-menu-popup',
      padding: 4,
      border: 0,
      radius: 'sheet',
      phone: { padding: { top: 24, right: 8, bottom: 8, left: 8 }, radius: 'modal' },
    },
    {
      name: 'Menu popup width',
      selector: OPEN_TOP,
      width: 224,
      phone: { width: 390 },
    },
    {
      name: 'Menu sheet sits on the bottom edge',
      selector: OPEN_MENU,
      at: ['phone'],
      width: 390,
      bottom: 0,
    },
    {
      name: 'Menu sheet grabber',
      selector: OPEN_MENU,
      at: ['phone'],
      pseudo: '::after',
      width: 36,
      height: 4,
    },
    {
      name: 'Menu item',
      selector: `${OPEN_TOP} .os-menu-item:not(:has(.os-menu-description))`,
      height: 28,
      fontSize: 13,
      lineHeight: 18,
      radius: 'mark',
      coarse: { height: 44, fontSize: 15, lineHeight: 20 },
    },
    {
      name: 'Menu danger item',
      selector: `${OPEN_MENU} .os-menu-item[data-tone="danger"]`,
      height: 28,
      color: 'bad',
      coarse: { height: 44 },
    },
    {
      name: 'Menu submenu item',
      selector: '.os-menu-item[aria-haspopup="menu"]',
      height: 28,
      fontSize: 13,
      lineHeight: 18,
      radius: 'mark',
      coarse: { height: 44, fontSize: 15, lineHeight: 20 },
    },
    {
      name: 'Menu checkbox and radio item',
      selector:
        '.os-menu-popup:not([data-submenu]) .os-menu-item[aria-checked]:not(:has(.os-menu-description))',
      height: 28,
      fontSize: 13,
      lineHeight: 18,
      radius: 'mark',
      coarse: { height: 44, fontSize: 15, lineHeight: 20 },
    },
    {
      name: 'Menu item with a description is two lines',
      selector: '.os-menu-item:has(.os-menu-description)',
      height: 44,
      padding: { top: 5, right: 8, bottom: 5, left: 8 },
      coarse: { height: 48 },
    },
    {
      name: 'Menu item description',
      selector: '.os-menu-description',
      fontSize: 12,
      lineHeight: 16,
      color: 'muted',
      coarse: { fontSize: 13, lineHeight: 18 },
    },
    {
      name: 'Menu trailing value',
      selector: '.os-menu-value',
      fontSize: 12,
      lineHeight: 16,
      color: 'muted',
      coarse: { fontSize: 13, lineHeight: 18 },
    },
    {
      name: 'Menu shortcut key',
      selector: '.os-menu-shortcut .os-kbd',
      height: 18,
      fontSize: 12,
      padding: { left: 2, right: 2 },
      border: 0,
      coarse: { height: 0, fontSize: 13 },
    },
    {
      name: 'Menu tick',
      selector: '.os-menu-popup:not([data-submenu]) .os-menu-check .os-icon',
      width: 14,
      height: 14,
      coarse: { height: 16, width: 16 },
    },
    {
      name: 'Menu submenu chevron',
      selector: '.os-menu-chevron',
      width: 14,
      height: 14,
      coarse: { height: 16, width: 16 },
    },
    { name: 'Menu separator', selector: `${OPEN_MENU} .os-menu-separator`, height: 2 },
    {
      name: 'Menu group label',
      selector: '.os-menu-heading',
      fontSize: 12,
      lineHeight: 16,
      fontWeight: 480,
      coarse: { fontSize: 13, lineHeight: 18 },
    },
  ],
  align: [
    {
      name: 'Menu item glyph on its label',
      check: 'on-text',
      row: '.os-menu-item:has(> svg.os-icon)',
      mark: ':scope > svg.os-icon',
      label: '.os-menu-label',
    },
    {
      name: 'Menu item check on its label',
      check: 'on-text',
      row: '.os-menu-item[aria-checked="true"]:has(.os-menu-check)',
      mark: '.os-menu-check svg',
      label: '.os-menu-label',
    },
    {
      name: 'Menu item shortcut on its label',
      check: 'on-text',
      row: '.os-menu-item:has(.os-menu-shortcut)',
      mark: '.os-menu-shortcut .os-kbd',
      label: '.os-menu-label',
      at: ['desktop'],
    },
    {
      name: 'Menu item chevron on its label',
      check: 'on-text',
      row: '.os-menu-item:has(.os-menu-chevron)',
      mark: '.os-menu-chevron',
      label: '.os-menu-label',
    },
  ],
  guestExceptions: [
    {
      selector: '.os-hit',
      props: [
        'color',
        'font-family',
        'font-size',
        'line-height',
        'height',
        'text-decoration-thickness',
        'text-underline-offset',
      ],
      reason:
        "The run link is the product's own link with the os-hit utility, which adds a tap area and nothing else, so on a host page it keeps the host's link type and colour by design.",
    },
  ],
  open: { activate: trigger, shows: menu },
  keyboard,
  phoneKeyboard,
} satisfies ComponentGates;

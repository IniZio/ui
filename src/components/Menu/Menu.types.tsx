import { Menu, MenuGroup, MenuItem, MenuRadioGroup, MenuRadioItem } from './Menu';

export const menus = [
  <Menu key="a" trigger={<button>Open</button>} className="max-w-96">
    <MenuRadioGroup label={<span title="release/2026-12">release/…</span>} className="grid">
      <MenuRadioItem value="a">A</MenuRadioItem>
    </MenuRadioGroup>
    <MenuGroup label={<span title="Actions in full">Actions</span>} className="grid">
      <MenuItem>Rename</MenuItem>
    </MenuGroup>
  </Menu>,
];

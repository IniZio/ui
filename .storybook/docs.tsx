import { DocsContainer, type DocsContainerProps } from '@storybook/addon-docs/blocks';
import { useMemo, type ComponentProps } from 'react';
import { create } from 'storybook/theming/create';
import { Table } from '../src/components/Table';
import { useLook, type Look } from './look';
import './docs.css';

const canvas = document.createElement('canvas').getContext('2d', { willReadFrequently: true });

/** Resolves a token on the current page to the opaque hex colour Storybook's theme maths needs, over the page ground. */
function hex(token: string) {
  const probe = document.createElement('span');
  document.body.append(probe);
  if (canvas) {
    for (const name of ['--os-bg', token]) {
      probe.style.color = `var(${name})`;
      canvas.fillStyle = getComputedStyle(probe).color;
      canvas.fillRect(0, 0, 1, 1);
    }
  }
  probe.remove();
  const pixel = canvas?.getImageData(0, 0, 1, 1).data ?? [];
  return '#' + [...pixel.slice(0, 3)].map((n) => n.toString(16).padStart(2, '0')).join('');
}

/** Storybook's own blocks, such as the props table and the story frame, in the package's colours and faces. */
function blocksTheme({ scheme }: Look) {
  const font = (token: string) =>
    getComputedStyle(document.documentElement).getPropertyValue(token).trim();
  return create({
    base: scheme === 'dark' ? 'dark' : 'light',
    fontBase: font('--os-font-text'),
    fontCode: font('--os-font-mono'),
    colorPrimary: hex('--os-primary'),
    colorSecondary: hex('--os-accent'),
    appBg: hex('--os-bg'),
    appContentBg: hex('--os-bg'),
    appPreviewBg: hex('--os-bg'),
    appBorderColor: hex('--os-line'),
    appBorderRadius: 8,
    textColor: hex('--os-text'),
    textMutedColor: hex('--os-muted'),
    textInverseColor: hex('--os-on-primary'),
    barBg: hex('--os-raised'),
    barTextColor: hex('--os-muted'),
    barHoverColor: hex('--os-text'),
    barSelectedColor: hex('--os-accent'),
    buttonBg: hex('--os-control'),
    buttonBorder: hex('--os-line-strong'),
    booleanBg: hex('--os-well'),
    booleanSelectedBg: hex('--os-control'),
    inputBg: hex('--os-field'),
    inputBorder: hex('--os-line-field'),
    inputTextColor: hex('--os-text'),
    inputBorderRadius: 6,
  });
}

/** Every docs page follows the toolbar: the package sets the ground, and Storybook's blocks take a theme read from the tokens. */
export function DocsFrame(props: DocsContainerProps) {
  const look = useLook();
  const theme = useMemo(() => blocksTheme(look), [look]);
  return <DocsContainer {...props} theme={theme} />;
}

/** A markdown table as the package's Table. It scrolls sideways when the page is narrower than its columns. */
export function MarkdownTable(props: ComponentProps<'table'>) {
  return (
    <div className="sb-unstyled docs-table">
      <Table {...props} rows="lined" />
    </div>
  );
}

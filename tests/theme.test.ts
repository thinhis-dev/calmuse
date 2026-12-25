import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../src/content/styles/theme.css'), 'utf8');

function palette(selector: string): Record<string, string> {
  const start = css.indexOf(`${selector} {`);
  const block = css.slice(start, css.indexOf('}', start));
  return Object.fromEntries([...block.matchAll(/(--cm-[\w-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2]]));
}

function tokens(selector: string): string[] {
  const start = css.indexOf(`${selector} {`);
  return [...css.slice(start, css.indexOf('}', start)).matchAll(/(--cm-[\w-]+):/g)].map((m) => m[1]!);
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

describe.each([
  ['light', ':root'],
  ['dark', ':root[data-cm-theme="dark"]'],
  ['grey light', ':root[data-cm-color="grey"]'],
  ['grey dark', ':root[data-cm-color="grey"][data-cm-theme="dark"]'],
  ['blue light', ':root[data-cm-color="blue"]'],
  ['blue dark', ':root[data-cm-color="blue"][data-cm-theme="dark"]'],
])('%s palette', (_name, selector) => {
  const p = palette(selector);
  const backgrounds = ['--cm-wash', '--cm-surface', '--cm-raised', '--cm-comment', '--cm-input', '--cm-button', '--cm-selected'];

  it('defines every token', () => {
    // A token left out would keep the brown palette's color.
    expect(tokens(selector)).toEqual(tokens(':root'));
    expect(Object.keys(p).length).toBeGreaterThanOrEqual(16);
  });

  it.each(['--cm-text', '--cm-text-secondary', '--cm-link'])('%s meets WCAG AA (4.5:1) on every background', (fg) => {
    for (const bg of backgrounds) expect(contrast(p[fg]!, p[bg]!), `${fg} on ${bg}`).toBeGreaterThanOrEqual(4.5);
  });

  it('the search box stands out from the window behind it', () => {
    // On the reading page only brown has a window darker than the page.
    const behind = p[selector.includes('data-cm-color') ? '--cm-surface' : '--cm-wash'];
    expect(p['--cm-input']).not.toBe(behind);
  });

  it('placeholder text and icons meet 3:1 (large text and UI components)', () => {
    for (const fg of ['--cm-placeholder', '--cm-icon', '--cm-icon-secondary']) {
      for (const bg of backgrounds) expect(contrast(p[fg]!, p[bg]!), `${fg} on ${bg}`).toBeGreaterThanOrEqual(3);
    }
  });

  it('button text meets 4.5:1 on the accent', () => {
    expect(contrast(p['--cm-on-accent']!, p['--cm-accent']!)).toBeGreaterThanOrEqual(4.5);
  });

  it('white chat text meets 4.5:1 on the reader\'s own bubbles', () => {
    expect(contrast('#ffffff', p['--cm-bubble']!)).toBeGreaterThanOrEqual(4.5);
  });
});

describe('Facebook variable overrides', () => {
  it('cover :root and the nested light/dark mode containers, with !important', () => {
    expect(css).toMatch(/:root,\s*:root \.__fb-light-mode,\s*:root \.__fb-dark-mode \{/);
    for (const v of ['--surface-background', '--web-wash', '--card-background', '--primary-text', '--secondary-text', '--divider', '--nav-bar-background', '--comment-background', '--accent', '--blue-link', '--popover-background', '--input-background', '--primary-icon', '--secondary-icon', '--messenger-card-background', '--mwp-message-row-background', '--chat-incoming-message-bubble-background-color']) {
      expect(css).toMatch(new RegExp(`${v}: var\\(--cm-[\\w-]+\\) !important;`));
    }
  });
});

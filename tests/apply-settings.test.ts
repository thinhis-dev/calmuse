import { describe, expect, it } from 'vitest';
import {
  applySettings,
  ATTR_DEBUG,
  ATTR_READING,
  ATTR_COLOR,
  ATTR_THEME,
  CACHE_KEY,
  fontFamily,
  type PageState,
  readCachedSettings,
  resolveTheme,
  showAttribute,
  writeCachedSettings,
} from '../src/content/apply-settings.ts';
import { DEFAULT_SETTINGS, type Settings } from '../src/shared/settings.ts';

const settings = (patch: Partial<Settings> = {}): Settings => ({ ...structuredClone(DEFAULT_SETTINGS), ...patch }) as Settings;

const page = (patch: Partial<PageState> = {}): PageState => ({ prefersDark: false, onFeed: true, ...patch });

describe('showAttribute', () => {
  it('turns the setting key into a kebab-case opt-out attribute', () => {
    expect(showAttribute('leftRail')).toBe('data-cm-show-left-rail');
    expect(showAttribute('peopleYouMayKnow')).toBe('data-cm-show-people-you-may-know');
  });
});

describe('applySettings', () => {
  it('sets no opt-out attributes for the defaults', () => {
    const root = document.createElement('html');
    applySettings(settings(), page(), root);
    expect([...root.attributes].map((a) => a.name)).toEqual([ATTR_THEME, ATTR_READING, 'style']);
    expect(root.getAttribute(ATTR_THEME)).toBe('light');
  });

  it('names the palette on the page, except for the default one', () => {
    const root = document.createElement('html');
    applySettings(settings({ color: 'grey' }), page(), root);
    expect(root.getAttribute(ATTR_COLOR)).toBe('grey');
    applySettings(settings(), page(), root);
    expect(root.hasAttribute(ATTR_COLOR)).toBe(false);
  });

  it('adds and removes attributes as settings change', () => {
    const root = document.createElement('html');
    const s = settings({ debug: true, theme: 'dark' });
    s.hide.stories = false;
    applySettings(s, page(), root);
    expect(root.hasAttribute(showAttribute('stories'))).toBe(true);
    expect(root.hasAttribute(ATTR_READING)).toBe(true);
    expect(root.hasAttribute(ATTR_DEBUG)).toBe(true);
    expect(root.getAttribute(ATTR_THEME)).toBe('dark');

    applySettings(settings({ readingLayout: false }), page({ prefersDark: true }), root);
    expect(root.hasAttribute(showAttribute('stories'))).toBe(false);
    expect(root.hasAttribute(ATTR_READING)).toBe(false);
    expect(root.hasAttribute(ATTR_DEBUG)).toBe(false);
    expect(root.getAttribute(ATTR_THEME)).toBe('dark');
  });
});

describe('reading layout', () => {
  it('is on by default, but only on Home feeds', () => {
    const root = document.createElement('html');
    applySettings(settings(), page(), root);
    expect(root.hasAttribute(ATTR_READING)).toBe(true);
    applySettings(settings(), page({ onFeed: false }), root);
    expect(root.hasAttribute(ATTR_READING)).toBe(false);
  });

  it('passes the reading settings to the stylesheet as variables', () => {
    const root = document.createElement('html');
    applySettings(settings({ reading: { font: 'lora', customFont: '', size: 24, lineHeight: 1.8, width: 30 } }), page(), root);
    const value = (name: string) => root.style.getPropertyValue(name);
    expect([value('--cm-font'), value('--cm-size'), value('--cm-line-height'), value('--cm-line-width')]).toEqual(['"Calmuse Lora", Georgia, serif', '24px', '1.8', '30']);
  });

  it('uses a font from the computer, and falls back to Literata when no name is given', () => {
    const reading = { ...DEFAULT_SETTINGS.reading, font: 'custom' as const };
    expect(fontFamily({ ...reading, customFont: 'Comic Neue' })).toMatch(/^"Comic Neue", /);
    expect(fontFamily(reading)).toMatch(/^"Calmuse Literata"/);
  });
});

describe('resolveTheme', () => {
  it('follows the system in auto and ignores it otherwise', () => {
    expect(resolveTheme('auto', true)).toBe('dark');
    expect(resolveTheme('auto', false)).toBe('light');
    expect(resolveTheme('light', true)).toBe('light');
    expect(resolveTheme('dark', false)).toBe('dark');
  });
});

describe('localStorage cache', () => {
  it('round-trips settings', () => {
    localStorage.clear();
    expect(readCachedSettings()).toBeNull();
    const s = settings({ theme: 'dark' });
    writeCachedSettings(s);
    expect(readCachedSettings()).toEqual(s);
  });

  it('falls back to null for a corrupted value and to defaults for missing keys', () => {
    localStorage.setItem(CACHE_KEY, '{not json');
    expect(readCachedSettings()).toBeNull();
    localStorage.setItem(CACHE_KEY, '{"theme":"dark"}');
    expect(readCachedSettings()?.hide).toEqual(DEFAULT_SETTINGS.hide);
  });

  it('survives a storage that throws', () => {
    const broken = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('full'); } } as unknown as Storage;
    expect(readCachedSettings(broken)).toBeNull();
    expect(() => writeCachedSettings(settings(), broken)).not.toThrow();
  });
});

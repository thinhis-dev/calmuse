import { describe, expect, it } from 'vitest';
import {
  applySettings,
  ATTR_DEBUG,
  ATTR_READING,
  ATTR_THEME,
  CACHE_KEY,
  readCachedSettings,
  resolveTheme,
  showAttribute,
  writeCachedSettings,
} from '../src/content/apply-settings.ts';
import { DEFAULT_SETTINGS, type Settings } from '../src/shared/settings.ts';

const settings = (patch: Partial<Settings> = {}): Settings => ({ ...structuredClone(DEFAULT_SETTINGS), ...patch }) as Settings;

describe('showAttribute', () => {
  it('turns the setting key into a kebab-case opt-out attribute', () => {
    expect(showAttribute('leftRail')).toBe('data-cm-show-left-rail');
    expect(showAttribute('peopleYouMayKnow')).toBe('data-cm-show-people-you-may-know');
  });
});

describe('applySettings', () => {
  it('sets no opt-out attributes for the defaults', () => {
    const root = document.createElement('html');
    applySettings(settings(), false, root);
    expect([...root.attributes].map((a) => a.name)).toEqual([ATTR_THEME]);
    expect(root.getAttribute(ATTR_THEME)).toBe('light');
  });

  it('adds and removes attributes as settings change', () => {
    const root = document.createElement('html');
    const s = settings({ readingMode: true, debug: true, theme: 'dark' });
    s.hide.stories = false;
    applySettings(s, false, root);
    expect(root.hasAttribute(showAttribute('stories'))).toBe(true);
    expect(root.hasAttribute(ATTR_READING)).toBe(true);
    expect(root.hasAttribute(ATTR_DEBUG)).toBe(true);
    expect(root.getAttribute(ATTR_THEME)).toBe('dark');

    applySettings(settings(), true, root);
    expect(root.hasAttribute(showAttribute('stories'))).toBe(false);
    expect(root.hasAttribute(ATTR_READING)).toBe(false);
    expect(root.hasAttribute(ATTR_DEBUG)).toBe(false);
    expect(root.getAttribute(ATTR_THEME)).toBe('dark');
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
    localStorage.setItem(CACHE_KEY, '{"readingMode":true}');
    expect(readCachedSettings()?.hide).toEqual(DEFAULT_SETTINGS.hide);
  });

  it('survives a storage that throws', () => {
    const broken = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('full'); } } as unknown as Storage;
    expect(readCachedSettings(broken)).toBeNull();
    expect(() => writeCachedSettings(settings(), broken)).not.toThrow();
  });
});

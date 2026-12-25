import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  applyPatch,
  DEFAULT_SETTINGS,
  HIDE_RULES,
  loadSettings,
  mergeSettings,
  onSettingsChanged,
  saveSettings,
  STORAGE_KEY,
} from '../src/shared/settings.ts';
import { installFakeChrome } from './helpers/fake-chrome.ts';

describe('mergeSettings', () => {
  it('returns the defaults for nothing stored', () => {
    expect(mergeSettings(undefined)).toEqual(DEFAULT_SETTINGS);
    expect(mergeSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(mergeSettings('garbage')).toEqual(DEFAULT_SETTINGS);
  });

  it('every hide rule is on by default', () => {
    expect(HIDE_RULES).toHaveLength(13);
    for (const rule of HIDE_RULES) expect(DEFAULT_SETTINGS.hide[rule]).toBe(true);
  });

  it('keeps stored values and fills missing keys from the defaults', () => {
    const merged = mergeSettings({ theme: 'dark', hide: { stories: false } });
    expect(merged.theme).toBe('dark');
    expect(merged.hide.stories).toBe(false);
    expect(merged.hide.leftRail).toBe(true);
    expect(merged.homeFeed).toBe('all');
  });

  it('drops unknown keys and replaces values of the wrong type', () => {
    const merged = mergeSettings({ theme: 'neon', color: 'pink', readingLayout: 'yes', homeFeed: 'marketplace', feedFilter: 'reels', extra: 1, hide: { logo: 0, bogus: true } });
    expect(merged.theme).toBe('auto');
    expect(merged.color).toBe('brown');
    expect(merged.readingLayout).toBe(true);
    expect(merged.homeFeed).toBe('all');
    expect(merged.feedFilter).toBe('all');
    expect(merged).not.toHaveProperty('extra');
    expect(merged.hide.logo).toBe(true);
    expect(merged.hide).not.toHaveProperty('bogus');
  });

  it('does not share the frozen defaults', () => {
    const merged = mergeSettings({});
    merged.hide.logo = false;
    expect(DEFAULT_SETTINGS.hide.logo).toBe(true);
  });
});

describe('settings stored by version 1.0', () => {
  it('turns the new layout on even where the old reading mode was off', () => {
    expect(mergeSettings({ readingMode: false, friendsFeed: true, feedFilter: 'friends' })).toMatchObject({ readingLayout: true, homeFeed: 'all', feedFilter: 'friends' });
  });

  it("keeps Facebook's own Home for users who had switched the redirect off", () => {
    expect(mergeSettings({ friendsFeed: false }).homeFeed).toBe('facebook');
    expect(mergeSettings({ friendsFeed: false, homeFeed: 'pages' }).homeFeed).toBe('pages');
  });
});

describe('reading settings', () => {
  it('keeps numbers in range and replaces wrong types', () => {
    expect(mergeSettings({ reading: { size: 99, lineHeight: 0, width: Number.NaN, font: 'papyrus' } }).reading).toEqual({ ...DEFAULT_SETTINGS.reading, size: 30, lineHeight: 1.3 });
  });

  it('strips anything from a font name that could end the CSS value', () => {
    expect(mergeSettings({ reading: { customFont: 'Arial"; } body { display: none' } }).reading.customFont).toBe('Arial  body  display none');
    expect(mergeSettings({ reading: { customFont: '  Phông chữ Việt 2 ' } }).reading.customFont).toBe('Phông chữ Việt 2');
  });

  it('patches one value without losing the others', () => {
    expect(applyPatch(mergeSettings({ reading: { font: 'lora' } }), { reading: { size: 24 } }).reading).toMatchObject({ font: 'lora', size: 24 });
  });
});

describe('applyPatch', () => {
  it('merges nested hide changes without losing other rules', () => {
    const next = applyPatch({ ...DEFAULT_SETTINGS, hide: { ...DEFAULT_SETTINGS.hide, logo: false } }, { hide: { stories: false }, theme: 'light' });
    expect(next.hide.logo).toBe(false);
    expect(next.hide.stories).toBe(false);
    expect(next.theme).toBe('light');
  });
});

describe('chrome.storage.sync', () => {
  let fake: ReturnType<typeof installFakeChrome>;
  beforeEach(() => {
    fake = installFakeChrome();
  });

  it('loads the defaults on first run', async () => {
    expect(await loadSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it('loads a partial stored object over the defaults', async () => {
    fake = installFakeChrome({ [STORAGE_KEY]: { readingLayout: false } });
    const s = await loadSettings();
    expect(s.readingLayout).toBe(false);
    expect(s.hide).toEqual(DEFAULT_SETTINGS.hide);
  });

  it('saves a patch on top of what is stored', async () => {
    await saveSettings({ hide: { composer: false } });
    await saveSettings({ theme: 'dark' });
    const stored = fake.data[STORAGE_KEY] as typeof DEFAULT_SETTINGS;
    expect(stored.theme).toBe('dark');
    expect(stored.hide.composer).toBe(false);
  });

  it('keeps every change when several are saved at once', async () => {
    await Promise.all([saveSettings({ theme: 'dark' }), saveSettings({ reading: { size: 24 } }), saveSettings({ reading: { font: 'lora' } })]);
    expect(fake.data[STORAGE_KEY]).toMatchObject({ theme: 'dark', reading: { size: 24, font: 'lora' } });
  });

  it('calls back with merged settings on a sync change, and stops after unsubscribe', async () => {
    const cb = vi.fn();
    const off = onSettingsChanged(cb);
    await saveSettings({ debug: true });
    expect(cb).toHaveBeenCalledTimes(1);
    expect(cb.mock.calls[0]![0].debug).toBe(true);
    expect(cb.mock.calls[0]![0].hide).toEqual(DEFAULT_SETTINGS.hide);

    fake.emit({ [STORAGE_KEY]: { newValue: {} } }, 'local');
    fake.emit({ other: { newValue: 1 } });
    expect(cb).toHaveBeenCalledTimes(1);

    off();
    await saveSettings({ debug: false });
    expect(cb).toHaveBeenCalledTimes(1);
  });
});

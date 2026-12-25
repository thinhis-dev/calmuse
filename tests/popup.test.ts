import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { HIDE_LABELS, initPopup, patchFor, renderHideRules, writeForm } from '../src/popup/popup.ts';
import { DEFAULT_SETTINGS, HIDE_RULES, HOME_FEEDS, STORAGE_KEY, type Settings } from '../src/shared/settings.ts';
import { installFakeChrome } from './helpers/fake-chrome.ts';

const html = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../src/popup/index.html'), 'utf8');

function mountPopup() {
  document.body.innerHTML = new DOMParser().parseFromString(html, 'text/html').body.innerHTML;
}

const input = (sel: string) => document.querySelector<HTMLInputElement>(sel)!;

describe('popup form', () => {
  beforeEach(() => {
    mountPopup();
    renderHideRules(document.getElementById('hide-rules')!);
  });

  it('has a labelled switch for every hide rule', () => {
    const switches = document.querySelectorAll<HTMLInputElement>('input[data-hide]');
    expect(switches).toHaveLength(HIDE_RULES.length);
    for (const s of switches) {
      expect(s.closest('label')?.textContent).toBe(HIDE_LABELS[s.dataset.hide as keyof typeof HIDE_LABELS]);
      expect(s.getAttribute('role')).toBe('switch');
    }
  });

  it('every control is labelled for screen readers', () => {
    for (const el of document.querySelectorAll('input, select')) expect(el.closest('label')?.textContent?.trim()).toBeTruthy();
    for (const b of document.querySelectorAll('button')) expect(b.textContent?.trim()).toBeTruthy();
  });

  it('writes settings into the form', () => {
    const s = structuredClone(DEFAULT_SETTINGS) as Settings;
    s.theme = 'dark';
    s.color = 'grey';
    s.readingLayout = false;
    s.homeFeed = 'groups';
    s.hide.stories = false;
    writeForm(document, s);
    expect(input('input[name="theme"][value="dark"]').checked).toBe(true);
    expect(input('input[name="theme"][value="auto"]').checked).toBe(false);
    expect(input('input[name="color"][value="grey"]').checked).toBe(true);
    expect(input('[data-key="readingLayout"]').checked).toBe(false);
    expect(document.querySelector<HTMLSelectElement>('[data-select="homeFeed"]')!.value).toBe('groups');
    expect(input('[data-hide="stories"]').checked).toBe(false);
    expect(input('[data-hide="logo"]').checked).toBe(true);
  });

  it('turns each control into a settings patch', () => {
    const light = input('input[name="theme"][value="light"]');
    light.checked = true;
    expect(patchFor(light)).toEqual({ theme: 'light' });
    const blue = input('input[name="color"][value="blue"]');
    blue.checked = true;
    expect(patchFor(blue)).toEqual({ color: 'blue' });
    const reading = input('[data-key="readingLayout"]');
    reading.checked = false;
    expect(patchFor(reading)).toEqual({ readingLayout: false });
    const home = document.querySelector<HTMLSelectElement>('[data-select="homeFeed"]')!;
    expect([...home.options].map((o) => o.value).sort()).toEqual([...HOME_FEEDS].sort());
    home.value = 'last';
    expect(patchFor(home)).toEqual({ homeFeed: 'last' });
    const stories = input('[data-hide="stories"]');
    stories.checked = false;
    expect(patchFor(stories)).toEqual({ hide: { stories: false } });
  });
});

describe('initPopup', () => {
  let fake: ReturnType<typeof installFakeChrome>;

  beforeEach(() => {
    mountPopup();
    fake = installFakeChrome({ [STORAGE_KEY]: { theme: 'light' } });
    Object.assign(globalThis.chrome, {
      runtime: { getManifest: () => ({ version: '1.2.3' }) },
      tabs: { query: vi.fn(async () => []), create: vi.fn(async () => ({})), update: vi.fn() },
    });
  });

  it('takes no input until the stored settings are in the form', async () => {
    const main = document.querySelector('main')!;
    const get = chrome.storage.sync.get.bind(chrome.storage.sync) as () => Promise<unknown>;
    let release = () => {};
    const gate = new Promise<void>((resolve) => (release = resolve));
    Object.assign(chrome.storage.sync, { get: async (...args: []) => (await gate, get(...args)) });
    const ready = initPopup();
    await Promise.resolve();
    expect(main.hasAttribute('inert')).toBe(true);
    release();
    await ready;
    expect(main.hasAttribute('inert')).toBe(false);
    expect(input('input[name="theme"][value="light"]').checked).toBe(true);
  });

  it('loads settings, saves a change and follows changes made elsewhere', async () => {
    await initPopup();
    expect(document.getElementById('version')!.textContent).toBe('v1.2.3');
    expect(input('input[name="theme"][value="light"]').checked).toBe(true);

    const stories = input('[data-hide="stories"]');
    stories.checked = false;
    stories.dispatchEvent(new Event('change', { bubbles: true }));
    await vi.waitFor(() => expect((fake.data[STORAGE_KEY] as Settings).hide.stories).toBe(false));
    expect((fake.data[STORAGE_KEY] as Settings).theme).toBe('light');

    await chrome.storage.sync.set({ [STORAGE_KEY]: { ...(fake.data[STORAGE_KEY] as Settings), readingLayout: false } });
    expect(input('[data-key="readingLayout"]').checked).toBe(false);
  });

  it('opens Facebook settings in a new tab when the active tab is not Facebook', async () => {
    const close = vi.spyOn(window, 'close').mockImplementation(() => {});
    await initPopup();
    document.getElementById('open-settings')!.click();
    await vi.waitFor(() => expect(chrome.tabs.create).toHaveBeenCalledWith({ url: 'https://www.facebook.com/settings' }));
    close.mockRestore();
  });

  it('opens Facebook settings in the active Facebook tab, keeping its host', async () => {
    const close = vi.spyOn(window, 'close').mockImplementation(() => {});
    (chrome.tabs.query as ReturnType<typeof vi.fn>).mockResolvedValue([{ id: 7, url: 'https://web.facebook.com/?filter=friends&sk=h_chr' }]);
    await initPopup();
    document.getElementById('open-settings')!.click();
    await vi.waitFor(() => expect(chrome.tabs.update).toHaveBeenCalledWith(7, { url: 'https://web.facebook.com/settings' }));
    close.mockRestore();
  });

  it('logs out through the active Facebook tab and reports a failure from it', async () => {
    (chrome.tabs.query as ReturnType<typeof vi.fn>).mockResolvedValue([{ id: 7, url: 'https://web.facebook.com/' }]);
    const sendMessage = vi.fn(async () => ({ ok: false, reason: 'The "Log out" item was not found.' }));
    Object.assign(chrome.tabs, { sendMessage });
    await initPopup();
    document.getElementById('log-out')!.click();
    await vi.waitFor(() => expect(document.getElementById('status')!.textContent).toBe('The "Log out" item was not found.'));
    expect(sendMessage).toHaveBeenCalledWith(7, { type: 'logout' });
  });

  it('opens the report panel in the active Facebook tab, and explains when it cannot', async () => {
    const close = vi.spyOn(window, 'close').mockImplementation(() => {});
    const status = () => document.getElementById('report-status')!.textContent;
    const sendMessage = vi.fn(async () => ({ ok: true }));
    Object.assign(chrome.tabs, { sendMessage });
    await initPopup();
    const button = document.getElementById('report-problem')!;
    button.click();
    await vi.waitFor(() => expect(status()).toContain('Open the Facebook page'));
    expect(sendMessage).not.toHaveBeenCalled();

    (chrome.tabs.query as ReturnType<typeof vi.fn>).mockResolvedValue([{ id: 7, url: 'https://www.facebook.com/' }]);
    button.click();
    await vi.waitFor(() => expect(close).toHaveBeenCalled());
    expect(sendMessage).toHaveBeenCalledWith(7, { type: 'report' });

    sendMessage.mockRejectedValue(new Error('no receiver'));
    button.click();
    await vi.waitFor(() => expect(status()).toContain('Reload the Facebook tab'));
    close.mockRestore();
  });
});

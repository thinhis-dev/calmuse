import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Shell, SHELL_ID, type ShellDeps } from '../src/content/shell.ts';
import { DEFAULT_SETTINGS, type Settings } from '../src/shared/settings.ts';

const settings = (patch: Partial<Settings> = {}): Settings => ({ ...structuredClone(DEFAULT_SETTINGS), ...patch }) as Settings;
const ALL = new URL('https://www.facebook.com/?filter=all&sk=h_chr');

describe('Shell', () => {
  let deps: { [K in keyof ShellDeps]: ReturnType<typeof vi.fn<ShellDeps[K]>> };
  let shell: Shell;
  const host = () => document.getElementById(SHELL_ID);
  const get = <T extends HTMLElement>(sel: string) => host()!.shadowRoot!.querySelector<T>(sel)!;
  const fire = (el: Element, type: string) => el.dispatchEvent(new Event(type, { bubbles: true }));

  beforeEach(() => {
    host()?.remove();
    document.body.innerHTML = '';
    deps = { save: vi.fn<ShellDeps['save']>(), preview: vi.fn<ShellDeps['preview']>(), refresh: vi.fn<ShellDeps['refresh']>() };
    shell = new Shell(deps);
    shell.update(settings(), ALL, true);
  });

  it('is shown only while the reading layout is', () => {
    expect(host()).not.toBeNull();
    shell.update(settings(), ALL, false);
    expect(host()).toBeNull();
    shell.update(settings(), ALL, true);
    expect(document.querySelectorAll(`#${SHELL_ID}`)).toHaveLength(1);
  });

  it('lists the places and marks the current feed', () => {
    const links = [...host()!.shadowRoot!.querySelectorAll('nav a')];
    expect(links.map((a) => a.textContent)).toEqual(['All', 'Friends', 'Favourites', 'Groups', 'Pages', 'Saved', 'Messenger']);
    const current = () => links.filter((a) => a.hasAttribute('aria-current')).map((a) => a.textContent);
    expect(current()).toEqual(['All']);
    shell.update(settings(), new URL('https://www.facebook.com/?filter=groups&sk=h_chr'), true);
    expect(current()).toEqual(['Groups']);
  });

  it("follows a feed through Facebook's own link when there is one", () => {
    document.body.innerHTML = '<div role="navigation" aria-label="Feeds"><a href="/?filter=friends&sk=h_chr">Friends</a></div>';
    const own = vi.fn((e: Event) => e.preventDefault());
    document.querySelector('a')!.addEventListener('click', own);
    const click = (init: MouseEventInit = {}) => {
      const event = new MouseEvent('click', { bubbles: true, cancelable: true, ...init });
      const stop = (e: Event) => e.preventDefault();
      get('nav a:nth-child(2)').dispatchEvent(event);
      stop(event);
    };
    click();
    expect(own).toHaveBeenCalledTimes(1);
    click({ ctrlKey: true });
    expect(own).toHaveBeenCalledTimes(1);
  });

  it('refreshes the feed', () => {
    get('#refresh').click();
    expect(deps.refresh).toHaveBeenCalledTimes(1);
  });

  it('opens and closes the Aa panel, and Escape returns focus to the button', () => {
    const button = get('#aa-button');
    expect(get('#panel').hidden).toBe(true);
    button.click();
    expect(get('#panel').hidden).toBe(false);
    expect(button.getAttribute('aria-expanded')).toBe('true');
    get('#size').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(get('#panel').hidden).toBe(true);
    expect(host()!.shadowRoot!.activeElement).toBe(button);
  });

  it('previews while a slider moves and saves when it stops', () => {
    const size = get<HTMLInputElement>('#size');
    size.value = '26';
    fire(size, 'input');
    expect(deps.preview).toHaveBeenCalledWith({ ...DEFAULT_SETTINGS.reading, size: 26 });
    expect(get('#size-value').textContent).toBe('26');
    expect(deps.save).not.toHaveBeenCalled();
    fire(size, 'change');
    expect(deps.save).toHaveBeenCalledWith({ reading: { ...DEFAULT_SETTINGS.reading, size: 26 } });
  });

  it('asks for a font name only for a font on the computer', () => {
    expect(get('#custom-row').hidden).toBe(true);
    const font = get<HTMLSelectElement>('#font');
    font.value = 'custom';
    fire(font, 'input');
    expect(get('#custom-row').hidden).toBe(false);
    const name = get<HTMLInputElement>('#custom-font');
    name.value = 'Georgia"';
    fire(name, 'change');
    expect(deps.save).toHaveBeenLastCalledWith({ reading: { ...DEFAULT_SETTINGS.reading, font: 'custom', customFont: 'Georgia' } });
  });

  it('saves the theme on its own', () => {
    const dark = get<HTMLInputElement>('input[value="dark"]');
    dark.checked = true;
    fire(dark, 'change');
    expect(deps.save).toHaveBeenCalledWith({ theme: 'dark' });
  });

  it('saves the colour on its own', () => {
    expect(get<HTMLInputElement>('input[value="brown"]').checked).toBe(true);
    const grey = get<HTMLInputElement>('input[value="grey"]');
    grey.checked = true;
    fire(grey, 'change');
    expect(deps.save).toHaveBeenCalledWith({ color: 'grey' });
  });

  it('follows settings changed elsewhere', () => {
    shell.update(settings({ theme: 'light', color: 'blue', reading: { ...DEFAULT_SETTINGS.reading, font: 'lora', width: 40 } }), ALL, true);
    expect(get<HTMLSelectElement>('#font').value).toBe('lora');
    expect(get<HTMLInputElement>('#width').value).toBe('40');
    expect(get<HTMLInputElement>('input[value="light"]').checked).toBe(true);
    expect(get<HTMLInputElement>('input[value="blue"]').checked).toBe(true);
  });

  it('labels every control', () => {
    for (const el of host()!.shadowRoot!.querySelectorAll('button')) expect(el.getAttribute('aria-label')).toBeTruthy();
    for (const el of host()!.shadowRoot!.querySelectorAll<HTMLInputElement>('input, select')) expect(el.labels?.[0]?.textContent?.trim(), el.id).toBeTruthy();
  });
});

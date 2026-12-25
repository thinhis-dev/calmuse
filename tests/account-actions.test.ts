import { beforeEach, describe, expect, it, vi } from 'vitest';
import { findLogoutItem, logOut } from '../src/content/account-actions.ts';
import { showAttribute } from '../src/content/apply-settings.ts';
import { fixture } from './helpers/fixtures.ts';

const ATTR = showAttribute('accountMenu');

describe('logOut', () => {
  beforeEach(() => {
    document.documentElement.removeAttribute(ATTR);
    document.body.innerHTML = fixture('top-bar');
  });

  it('finds "Log out" in the real account menu', () => {
    document.body.insertAdjacentHTML('beforeend', fixture('account-menu'));
    expect(findLogoutItem(document)?.textContent).toContain('Log out');
  });

  it('finds the account button and "Đăng xuất" in Vietnamese', async () => {
    document.body.innerHTML = fixture('top-bar') + fixture('account-menu').replace('>Log out<', '>Đăng xuất<');
    const item = findLogoutItem(document)!;
    expect(item.textContent).toContain('Đăng xuất');
    const clicked = vi.fn();
    item.addEventListener('click', clicked);
    expect(await logOut(document, 500)).toEqual({ ok: true });
    expect(clicked).toHaveBeenCalledTimes(1);
  });

  it('opens the account menu and clicks "Log out"', async () => {
    const button = document.querySelector<HTMLElement>('[aria-label="Account, your profile"]')!;
    let clickedItem = '';
    button.addEventListener('click', () => {
      // The menu is only shown while the account control is visible again.
      expect(document.documentElement.hasAttribute(ATTR)).toBe(true);
      document.body.insertAdjacentHTML('beforeend', fixture('account-menu'));
      document.querySelectorAll('[role="menuitem"]').forEach((i) => i.addEventListener('click', () => (clickedItem = i.textContent ?? '')));
    });
    expect(await logOut(document, 500)).toEqual({ ok: true });
    expect(clickedItem).toContain('Log out');
  });

  it('reports failure and leaves the account menu visible when the item is missing', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const result = await logOut(document, 300);
    expect(result.ok).toBe(false);
    expect(document.documentElement.hasAttribute(ATTR)).toBe(true);
  });

  it('clicks nothing in a language it does not know, and leaves the account menu visible', async () => {
    document.body.innerHTML = fixture('top-bar') + fixture('account-menu').replace('>Log out<', '>Abmelden<');
    const clicked = vi.fn();
    for (const item of document.querySelectorAll('[role="menuitem"]')) item.addEventListener('click', clicked);
    expect((await logOut(document, 200)).ok).toBe(false);
    expect(clicked).not.toHaveBeenCalled();
    expect(document.documentElement.hasAttribute(ATTR)).toBe(true);
  });

  it('reports failure when there is no account button at all', async () => {
    document.body.innerHTML = '';
    expect(await logOut(document, 200)).toMatchObject({ ok: false });
  });
});

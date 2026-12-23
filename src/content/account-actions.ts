import type { LogoutResult } from '../shared/messages.ts';
import { showAttribute } from './apply-settings.ts';
import { en, type Locale } from './locale/en.ts';
import { ACCOUNT_BUTTON, ACCOUNT_DIALOG, MENU_ITEM } from './selectors.ts';
import { normalizeLabel } from '../shared/text.ts';

const ACCOUNT_MENU_ATTR = showAttribute('accountMenu');

export interface WaitOptions {
  timeoutMs: number;
  intervalMs?: number;
}

/** Polls until find() returns an element, or resolves null after the timeout. */
export function waitFor<T>(find: () => T | null, { timeoutMs, intervalMs = 100 }: WaitOptions): Promise<T | null> {
  return new Promise((resolve) => {
    const started = Date.now();
    const tick = () => {
      const found = find();
      if (found) resolve(found);
      else if (Date.now() - started >= timeoutMs) resolve(null);
      else setTimeout(tick, intervalMs);
    };
    tick();
  });
}

export function findLogoutItem(doc: Document, locale: Locale = en): HTMLElement | null {
  const dialog = doc.querySelector(ACCOUNT_DIALOG);
  if (!dialog) return null;
  for (const item of dialog.querySelectorAll<HTMLElement>(MENU_ITEM)) {
    if (normalizeLabel(item.textContent) === locale.logOut) return item;
  }
  return null;
}

/**
 * Logs out the way a person would: Facebook logs out with a POST that carries a
 * security token, so there is no URL to open. Shows the hidden account menu for a
 * moment, opens it and clicks "Log out". If that fails, the account menu stays
 * visible for this page so the user can log out by hand.
 */
export async function logOut(doc: Document = document, timeoutMs = 10_000): Promise<LogoutResult> {
  const root = doc.documentElement;
  const wasShown = root.hasAttribute(ACCOUNT_MENU_ATTR);
  root.setAttribute(ACCOUNT_MENU_ATTR, '');

  const button = await waitFor(() => doc.querySelector<HTMLElement>(ACCOUNT_BUTTON), { timeoutMs });
  if (!button) return { ok: false, reason: 'The account button was not found on this page.' };
  if (!findLogoutItem(doc)) button.click();

  const item = await waitFor(() => findLogoutItem(doc), { timeoutMs: Math.min(timeoutMs, 5000) });
  if (!item) return { ok: false, reason: 'The "Log out" item was not found. The account menu is now visible: log out from there.' };
  item.click();
  if (!wasShown) {
    // The page is about to unload; restore the setting in case it does not.
    setTimeout(() => root.removeAttribute(ACCOUNT_MENU_ATTR), 5000);
  }
  return { ok: true };
}

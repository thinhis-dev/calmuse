import type { LogoutResult } from '../shared/messages.ts';
import { showAttribute } from './apply-settings.ts';
import { ACCOUNT_BUTTON, ACCOUNT_MENU_ITEM } from './selectors.ts';
import { normalizeLabel } from '../shared/text.ts';

const ACCOUNT_MENU_ATTR = showAttribute('accountMenu');

/**
 * The one thing Calmuse finds by its words, in each language it knows. Nothing else marks this
 * item, and clicking a neighbour would leave someone logged in who believes they are not.
 */
const LOG_OUT = ['Log out', 'Đăng xuất'];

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

export function findLogoutItem(doc: Document): HTMLElement | null {
  const items = [...doc.querySelectorAll<HTMLElement>(ACCOUNT_MENU_ITEM)];
  return items.find((item) => LOG_OUT.includes(normalizeLabel(item.textContent))) ?? null;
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

import { createHash } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { test as base, chromium, type BrowserContext, type Page } from '@playwright/test';
import { blockedSectionPage, feedPage, messagesPage } from './fake-facebook.ts';

export const EXTENSION_DIR = resolve(import.meta.dirname, '../dist');

/** Chrome derives an unpacked extension's ID from the SHA-256 of its absolute path, written in the letters a–p. */
export function unpackedExtensionId(dir: string): string {
  const hex = createHash('sha256').update(dir).digest('hex').slice(0, 32);
  return [...hex].map((c) => String.fromCharCode(97 + parseInt(c, 16))).join('');
}

export const FB = 'https://www.facebook.com';

/** Facebook's own font policy (checked 2026-12-22): bundled fonts must load in spite of it. */
const FONT_POLICY = 'font-src data: *.facebook.com *.fbcdn.net *.fbsbx.com https://fonts.gstatic.com';

/** Serves the fake facebook.com and blocks every other request, so tests never reach the real site. */
async function routeFakeFacebook(context: BrowserContext) {
  await context.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.protocol === 'chrome-extension:' || url.protocol === 'data:') return route.continue();
    if (url.hostname !== 'www.facebook.com' || route.request().resourceType() !== 'document') return route.abort();
    const body = /^\/(reel|reels|marketplace|gaming|watch)(\/|$)/.test(url.pathname)
      ? blockedSectionPage()
      : url.pathname.startsWith('/messages')
        ? messagesPage()
        : feedPage();
    return route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', headers: { 'content-security-policy': FONT_POLICY }, body });
  });
}

export const test = base.extend<{ context: BrowserContext; page: Page; extensionId: string; popup: () => Promise<Page> }>({
  // eslint-disable-next-line no-empty-pattern
  context: async ({}, use) => {
    const userDataDir = mkdtempSync(join(tmpdir(), 'calmuse-e2e-'));
    const context = await chromium.launchPersistentContext(userDataDir, {
      channel: 'chromium',
      colorScheme: 'light',
      args: [`--disable-extensions-except=${EXTENSION_DIR}`, `--load-extension=${EXTENSION_DIR}`],
    });
    await routeFakeFacebook(context);
    await use(context);
    await context.close();
    rmSync(userDataDir, { recursive: true, force: true });
  },
  page: async ({ context }, use) => {
    await use(context.pages()[0] ?? (await context.newPage()));
  },
  // eslint-disable-next-line no-empty-pattern
  extensionId: async ({}, use) => use(unpackedExtensionId(EXTENSION_DIR)),
  popup: async ({ context, extensionId }, use) => {
    await use(async () => {
      const popup = await context.newPage();
      await popup.goto(`chrome-extension://${extensionId}/popup/index.html`);
      // The popup takes no input until the stored settings are in the form.
      await popup.locator('main:not([inert])').waitFor();
      return popup;
    });
  },
});

export { expect } from '@playwright/test';

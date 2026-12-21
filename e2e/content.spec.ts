import type { Page } from '@playwright/test';
import { expect, FB, test } from './extension.ts';
import { fixture } from './fake-facebook.ts';

const FRIENDS = `${FB}/?filter=friends&sk=h_chr`;

const isHidden = (page: Page, selector: string) =>
  page.locator(selector).first().evaluate((el) => {
    for (let e: Element | null = el; e; e = e.parentElement) if (getComputedStyle(e).display === 'none') return true;
    return false;
  });

test.describe('first paint', () => {
  test('hidden elements and the theme are applied before the page finishes parsing', async ({ page }) => {
    await page.goto(FRIENDS);
    const first = await page.evaluate(() => (window as unknown as { __firstPaint: Record<string, string> }).__firstPaint);
    expect(first).toEqual({ storiesDisplay: 'none', leftRailDisplay: 'none', theme: 'light' });
  });
});

test.describe('static declutter', () => {
  test('leaves only search, Home and Messenger in the top bar, and hides page chrome', async ({ page }) => {
    await page.goto(FRIENDS);
    for (const sel of [
      '[role="navigation"][aria-label="Shortcuts"]',
      '[role="banner"] a[aria-label="Reels"]',
      '[role="banner"] a[aria-label="Marketplace"]',
      '[role="banner"] a[aria-label="Groups"]',
      '[role="banner"] a[aria-label="Gaming"]',
      '[aria-label="Facebook menu"]',
      '[aria-label="Notifications"]',
      '[aria-label="Account, your profile"]',
      '[role="banner"] a[aria-label="Facebook"]',
      '[aria-label="Photo/video"]',
      '[role="region"][aria-label="Stories"]',
      '[aria-label^="Share "][aria-label*="post"]',
      '[aria-label$="sponsored content"]',
    ]) {
      expect(await isHidden(page, sel), sel).toBe(true);
    }
    for (const sel of ['[role="banner"] a[aria-label="Home"]', '[aria-label="Messenger"]', 'input[aria-label="Search Facebook"]', '.feed-list']) {
      expect(await isHidden(page, sel), sel).toBe(false);
    }
  });
});

test.describe('feed filter', () => {
  test('hides shelves and ads, keeps posts, and catches units added while scrolling', async ({ page }) => {
    await page.goto(FRIENDS);
    const hiddenUnits = () => page.locator('.unit[data-cm-hidden]').evaluateAll((els) => els.map((e) => `${e.getAttribute('data-name')}:${e.getAttribute('data-cm-hidden')}`));
    await expect.poll(hiddenUnits).toEqual(['reels-shelf:reelsShelf', 'ad-in-feed:sponsored', 'pymk-shelf:peopleYouMayKnow', 'ad-in-feed-carousel:sponsored', 'ad-in-feed-text-label:sponsored']);
    await expect(page.locator('.unit[data-name="post-friend"]')).toBeVisible();
    await expect(page.locator('.unit[data-name="post-group"]')).toBeVisible();

    // Simulated scrolling: Facebook appends units over time and refills emptied ones.
    const later = [fixture('post-group'), fixture('ad-in-feed-message'), fixture('reels-shelf')];
    for (const [i, html] of later.entries()) {
      await page.evaluate(([h, n]) => document.querySelector('.feed-list')!.insertAdjacentHTML('beforeend', `<div class="unit" data-name="${n}">${h}</div>`), [html, `later-${i}`]);
    }
    await page.evaluate((h) => (document.querySelector('.unit[data-name="unit-emptied"]')!.innerHTML = h), fixture('ad-in-feed'));
    await expect.poll(hiddenUnits).toEqual([
      'reels-shelf:reelsShelf',
      'ad-in-feed:sponsored',
      'pymk-shelf:peopleYouMayKnow',
      'unit-emptied:sponsored',
      'ad-in-feed-carousel:sponsored',
      'ad-in-feed-text-label:sponsored',
      'later-1:sponsored',
      'later-2:reelsShelf',
    ]);
  });
});

test.describe('navigation', () => {
  test('Home opens the Friends feed with no loop', async ({ page }) => {
    await page.goto(`${FB}/`);
    await expect(page).toHaveURL(FRIENDS);
    await page.waitForTimeout(800);
    await expect(page).toHaveURL(FRIENDS);
    await expect(page.locator('[role="banner"] a[aria-label="Home"]')).toHaveAttribute('href', '/?filter=friends&sk=h_chr');
  });

  test('blocked sections show the interstitial, and "Continue anyway" works', async ({ page }) => {
    await page.goto(`${FB}/reel/123`);
    const overlay = page.locator('#calmuse-interstitial');
    await expect(overlay).toBeVisible();
    await expect(overlay.getByRole('heading')).toHaveText('This section is hidden by Calmuse');
    await expect(overlay.getByRole('button', { name: 'Back to feed' })).toBeFocused();
    await overlay.getByRole('button', { name: 'Continue anyway' }).click();
    await expect(overlay).toHaveCount(0);
  });

  test('"Back to feed" returns to the chosen feed', async ({ page }) => {
    await page.goto(`${FB}/marketplace/`);
    await page.getByRole('button', { name: 'Back to feed' }).click();
    await expect(page).toHaveURL(FRIENDS);
  });

  test('single-page navigation to a blocked section is caught', async ({ page }) => {
    await page.goto(FRIENDS);
    await page.evaluate(() => history.pushState(null, '', '/watch/?v=1'));
    await expect(page.locator('#calmuse-interstitial')).toBeVisible();
    await page.evaluate(() => history.pushState(null, '', '/?filter=friends&sk=h_chr'));
    await expect(page.locator('#calmuse-interstitial')).toHaveCount(0);
  });

  test('the Messenger button opens the full Messages page', async ({ page }) => {
    await page.goto(FRIENDS);
    let pageSawClick = false;
    await page.exposeFunction('__pageClick', () => (pageSawClick = true));
    await page.evaluate(() => document.addEventListener('click', () => (window as unknown as { __pageClick: () => void }).__pageClick()));
    await page.locator('[role="button"][aria-label="Messenger"]').first().click();
    await expect(page).toHaveURL(`${FB}/messages/`);
    expect(pageSawClick).toBe(false);
  });
});

test.describe('popup', () => {
  test('every switch applies to an open Facebook tab with no reload, and is kept', async ({ page, popup }) => {
    await page.goto(FRIENDS);
    await page.evaluate(() => ((window as unknown as { __loadMarker: number }).__loadMarker = 1));
    const p = await popup();
    await p.getByRole('heading', { name: 'Hide' }).click();

    await p.locator('label.switch', { hasText: 'Stories' }).locator('input').uncheck();
    await expect(page.locator('[role="region"][aria-label="Stories"]')).toBeVisible();

    await p.locator('label.switch', { hasText: 'Sponsored posts and ads' }).locator('input').uncheck();
    await expect(page.locator('.unit[data-name="ad-in-feed"]')).toBeVisible();
    await expect(page.locator('[aria-label$="sponsored content"]').first()).toBeVisible();

    await p.getByRole('radio', { name: 'Dark' }).check();
    await expect(page.locator('html')).toHaveAttribute('data-cm-theme', 'dark');

    await p.locator('label.switch', { hasText: 'Reading mode' }).locator('input').check();
    await expect(page.locator('html')).toHaveAttribute('data-cm-reading', '');
    await expect(page.locator('[role="complementary"]')).toBeHidden();

    expect(await page.evaluate(() => (window as unknown as { __loadMarker?: number }).__loadMarker)).toBe(1);

    // Kept across sessions: a fresh page load starts with the saved settings.
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-cm-theme', 'dark');
    await expect(page.locator('[role="region"][aria-label="Stories"]')).toBeVisible();
    const p2 = await popup();
    await expect(p2.locator('label.switch', { hasText: 'Reading mode' }).locator('input')).toBeChecked();
  });

  test('switching the Friends feed off restores Home', async ({ page, popup }) => {
    const p = await popup();
    await p.locator('label.switch', { hasText: 'Open Home on the Friends feed' }).locator('input').uncheck();
    await expect.poll(() => p.evaluate(async () => ((await chrome.storage.sync.get('settings')).settings as { friendsFeed?: boolean } | undefined)?.friendsFeed)).toBe(false);
    await page.goto(`${FB}/`);
    await page.waitForTimeout(500);
    await expect(page).toHaveURL(`${FB}/`);
    await expect(page.locator('[role="banner"] a[aria-label="Home"]')).toHaveAttribute('href', /^(\/|https:\/\/www\.facebook\.com\/)$/);
  });
});

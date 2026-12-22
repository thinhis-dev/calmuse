import type { Page } from '@playwright/test';
import { expect, FB, test } from './extension.ts';
import { fixture } from './fake-facebook.ts';

const FEED = `${FB}/?filter=all&sk=h_chr`;

const isHidden = (page: Page, selector: string) =>
  page.locator(selector).first().evaluate((el) => {
    for (let e: Element | null = el; e; e = e.parentElement) if (getComputedStyle(e).display === 'none') return true;
    return false;
  });

test.describe('first paint', () => {
  test('hidden elements and the theme are applied before the page finishes parsing', async ({ page }) => {
    await page.goto(FEED);
    const first = await page.evaluate(() => (window as unknown as { __firstPaint: Record<string, string> }).__firstPaint);
    expect(first).toEqual({ storiesDisplay: 'none', leftRailDisplay: 'none', theme: 'light' });
  });
});

test.describe('static declutter', () => {
  test('leaves only search from the top bar, and hides page chrome', async ({ page }) => {
    await page.goto(FEED);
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
    for (const sel of ['input[aria-label="Search Facebook"]', '.feed-list']) {
      expect(await isHidden(page, sel), sel).toBe(false);
    }
  });
});

test.describe('feed filter', () => {
  test('hides shelves and ads, keeps posts, and catches units added while scrolling', async ({ page }) => {
    await page.goto(FEED);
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
  test('Home opens the All feed with no loop', async ({ page }) => {
    await page.goto(`${FB}/`);
    await expect(page).toHaveURL(FEED);
    await page.waitForTimeout(800);
    await expect(page).toHaveURL(FEED);
    await expect(page.locator('[role="banner"] a[aria-label="Home"]')).toHaveAttribute('href', '/?filter=all&sk=h_chr');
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
    await expect(page).toHaveURL(FEED);
  });

  test('single-page navigation to a blocked section is caught', async ({ page }) => {
    await page.goto(FEED);
    await page.evaluate(() => history.pushState(null, '', '/watch/?v=1'));
    await expect(page.locator('#calmuse-interstitial')).toBeVisible();
    await page.evaluate(() => history.pushState(null, '', '/?filter=all&sk=h_chr'));
    await expect(page.locator('#calmuse-interstitial')).toHaveCount(0);
  });

  test('the Messenger button opens the full Messages page outside the reading layout', async ({ page }) => {
    await page.goto(`${FB}/groups/feed/`);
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
    await page.goto(FEED);
    await page.evaluate(() => ((window as unknown as { __loadMarker: number }).__loadMarker = 1));
    const p = await popup();
    await p.getByRole('heading', { name: 'Hide' }).click();

    await p.locator('label.switch', { hasText: 'Stories' }).locator('input').uncheck();
    await expect(page.locator('[role="region"][aria-label="Stories"]')).toBeVisible();

    await p.locator('label.switch', { hasText: 'Sponsored posts and ads' }).locator('input').uncheck();
    await expect(page.locator('.unit[data-name="ad-in-feed"]')).toBeVisible();

    await p.getByRole('radio', { name: 'Dark' }).check();
    await expect(page.locator('html')).toHaveAttribute('data-cm-theme', 'dark');

    await expect(page.locator('html')).toHaveAttribute('data-cm-reading', '');
    await p.locator('label.switch', { hasText: 'Book-like reading page' }).locator('input').uncheck();
    await expect(page.locator('html')).not.toHaveAttribute('data-cm-reading');
    await expect(page.locator('#calmuse-shell')).toHaveCount(0);
    await expect(page.locator('[role="banner"] a[aria-label="Home"]')).toBeVisible();
    await expect(page.locator('[aria-label$="sponsored content"]').first()).toBeVisible();

    expect(await page.evaluate(() => (window as unknown as { __loadMarker?: number }).__loadMarker)).toBe(1);

    // Kept across sessions: a fresh page load starts with the saved settings.
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-cm-theme', 'dark');
    await expect(page.locator('[role="region"][aria-label="Stories"]')).toBeVisible();
    const p2 = await popup();
    await expect(p2.locator('label.switch', { hasText: 'Book-like reading page' }).locator('input')).not.toBeChecked();
  });

  test('"Open Home on" picks the feed, and can restore Facebook\'s own Home', async ({ page, popup }) => {
    const p = await popup();
    const choose = async (value: string) => {
      await p.locator('select[data-select="homeFeed"]').selectOption(value);
      await expect.poll(() => p.evaluate(async () => ((await chrome.storage.sync.get('settings')).settings as { homeFeed?: string } | undefined)?.homeFeed)).toBe(value);
    };
    await choose('friends');
    await page.goto(`${FB}/`);
    await expect(page).toHaveURL(`${FB}/?filter=friends&sk=h_chr`);
    await choose('facebook');
    await page.goto(`${FB}/`);
    await page.waitForTimeout(500);
    await expect(page).toHaveURL(`${FB}/`);
    await expect(page.locator('[role="banner"] a[aria-label="Home"]')).toHaveAttribute('href', /^(\/|https:\/\/www\.facebook\.com\/)$/);
  });
});

test.describe('reading layout', () => {
  const text = '[data-ad-rendering-role="story_message"] [dir="auto"]';

  test('centers one page and sets book type, with no card shadows', async ({ page }) => {
    await page.setViewportSize({ width: 1600, height: 900 });
    await page.goto(FEED);
    const box = (await page.locator('.feed-list').boundingBox())!;
    expect(box.width).toBeCloseTo(1600 * 0.48, -1);
    expect(Math.abs(box.x + box.width / 2 - 800)).toBeLessThan(12);
    const style = await page.locator(text).first().evaluate((el) => ({ size: getComputedStyle(el).fontSize, family: getComputedStyle(el).fontFamily }));
    expect(style.size).toBe('20px');
    expect(style.family).toContain('Calmuse Literata');
  });

  test("loads the bundled font under Facebook's font policy, Vietnamese included", async ({ page }) => {
    await page.goto(FEED);
    await page.locator(text).first().evaluate((el) => (el.textContent = 'Chiếc thuyền nhỏ ở phía xa'));
    const loaded = () => page.evaluate(() => [...document.fonts].filter((f) => f.family.includes('Literata') && f.status === 'loaded').map((f) => f.unicodeRange.includes('U+1EA0') || f.unicodeRange.toUpperCase().includes('1EA0')));
    await expect.poll(async () => (await loaded()).includes(true)).toBe(true);
    expect((await loaded()).length).toBeGreaterThanOrEqual(2);
  });

  test('Aa changes apply at once and survive a reload', async ({ page }) => {
    await page.goto(FEED);
    await page.getByRole('button', { name: 'Reading controls' }).click();
    await page.getByRole('slider', { name: 'Text size' }).fill('26');
    await page.getByRole('combobox', { name: 'Font', exact: true }).selectOption('lora');
    await page.getByRole('radio', { name: 'Dark' }).check({ force: true });
    const now = () => page.locator(text).first().evaluate((el) => `${getComputedStyle(el).fontSize} ${getComputedStyle(el).fontFamily.split(',')[0]} ${document.documentElement.getAttribute('data-cm-theme')}`);
    await expect.poll(now).toBe('26px "Calmuse Lora" dark');
    await page.reload();
    await expect.poll(now).toBe('26px "Calmuse Lora" dark');
  });

  test('the menu switches feeds, and refresh reloads the page', async ({ page }) => {
    await page.setViewportSize({ width: 1600, height: 900 });
    await page.goto(FEED);
    await page.evaluate(() => ((window as unknown as { __loadMarker: number }).__loadMarker = 1));
    await page.getByRole('button', { name: 'Refresh feed' }).click();
    await expect.poll(() => page.evaluate(() => (window as unknown as { __loadMarker?: number }).__loadMarker)).toBeUndefined();
    await page.getByRole('link', { name: 'Groups', exact: true }).last().click();
    await expect(page).toHaveURL(`${FB}/?filter=groups&sk=h_chr`);
    await expect(page.getByRole('navigation', { name: 'Calmuse menu' }).locator('[aria-current]')).toHaveText('Groups');
  });

  test('the controls step aside while a post or photo covers the feed', async ({ page }) => {
    await page.goto(FEED);
    const shellShown = () => page.locator('#calmuse-shell').evaluate((el) => getComputedStyle(el).display !== 'none');
    expect(await shellShown()).toBe(true);
    for (const [name, value] of [['aria-hidden', 'true'], ['hidden', '']] as const) {
      await page.evaluate(([n, v]) => document.querySelector('.row')!.setAttribute(n, v), [name, value] as const);
      expect(await shellShown(), name).toBe(false);
      await page.evaluate((n) => document.querySelector('.row')!.removeAttribute(n), name);
      expect(await shellShown()).toBe(true);
    }
  });

  test('stays off outside Home feeds', async ({ page }) => {
    await page.goto(`${FB}/groups/feed/`);
    await expect(page.locator('html')).toHaveAttribute('data-cm-theme', 'light');
    await expect(page.locator('html')).not.toHaveAttribute('data-cm-reading');
    await expect(page.locator('#calmuse-shell')).toHaveCount(0);
  });
});

import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { expect, FB, test } from './extension.ts';
import { FEED_UNITS, feedPage, fixture, otherLanguagePage } from './fake-facebook.ts';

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
  test('hides the Stories shelf between posts, and shows it when Stories are switched on', async ({ page, popup }) => {
    await page.goto(FEED);
    await page.evaluate(() => document.querySelector('.feed-list')!.insertAdjacentHTML('beforeend', '<div class="unit"><div aria-posinset="99" data-focus="feed_story" id="shelf"><span>Stories</span><div role="region" aria-label="stories in feed"><a href="/stories/1/">x</a></div></div></div>'));
    await expect(page.locator('#shelf')).toBeHidden();
    const settings = await popup();
    await settings.getByText('Hide', { exact: true }).click();
    await settings.getByRole('switch', { name: 'Stories' }).click();
    await expect(page.locator('#shelf')).toBeVisible();
  });

  test('works on the feed that has no aria-posinset', async ({ page }) => {
    const html = feedPage([...FEED_UNITS, 'ad-in-feed-no-position']).replace(/ aria-posinset="\d+"/g, '');
    await page.route(FEED, (route) => route.fulfill({ contentType: 'text/html; charset=utf-8', body: html }));
    await page.goto(FEED);
    for (const name of ['reels-shelf', 'pymk-shelf', 'ad-in-feed', 'ad-in-feed-carousel', 'ad-in-feed-text-label', 'ad-in-feed-no-position']) {
      await expect(page.locator(`.unit[data-name="${name}"]`), name).toBeHidden();
    }
    const post = page.locator('.unit[data-name="post-friend"]');
    await expect(post).toBeVisible();
    await expect(post.locator('svg:has(> mask)').first()).toBeHidden();
    // The reading page's own width and background, not Facebook's column.
    const [width, expected] = await page.locator('.feed-list').evaluate((el) => [el.getBoundingClientRect().width, Math.max(innerWidth * 0.48, 560)]);
    expect(width).toBeCloseTo(expected!, 0);
  });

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

test.describe('Facebook in another language', () => {
  test('gets the same reading page: no chrome, shelves, ads, pictures or counts', async ({ page }) => {
    await page.route(FEED, (route) => route.fulfill({ contentType: 'text/html; charset=utf-8', body: otherLanguagePage() }));
    await page.goto(FEED);
    await expect(page.locator('.unit[data-cm-hidden]')).toHaveCount(5);
    const post = '.unit[data-name="post-friend"]';
    const button = (name: string) => `${post} [role="button"]:has([data-ad-rendering-role="${name}_button"])`;
    for (const sel of [
      '.row > [role="navigation"]',
      '[role="banner"] [role="navigation"]:has(li)',
      ...[1, 2, 3, 4].map((n) => `[role="banner"] [role="navigation"]:not(:has(li)) > div:nth-child(${n})`),
      '[role="banner"] a:has(svg[viewBox="0 0 36 36"])',
      '[role="main"] [role="region"]:has(input[type="file"])',
      '[role="main"] [role="region"]:has([role="grid"])',
      '[role="complementary"]',
      `${post} svg:has(> mask)`,
      `${post} [role="toolbar"]`,
      `${button('comment')} span[dir="auto"]`,
      button('share'),
    ]) {
      expect(await isHidden(page, sel), sel).toBe(true);
    }
    for (const sel of ['[role="banner"] input[type="search"]', `${post} h4`, button('like'), button('comment'), `${post} [aria-haspopup="menu"]`]) {
      expect(await isHidden(page, sel), sel).toBe(false);
    }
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
    await page.goto(`${FB}/reel/`);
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

  test('one opened video plays, the next asks, and "Back to feed" returns to the same place without a reload', async ({ page }) => {
    await page.goto(FEED);
    const overlay = page.locator('#calmuse-interstitial');
    await page.evaluate(() => {
      (window as unknown as { __loadMarker: number }).__loadMarker = 1;
      window.scrollTo(0, 300);
      history.pushState(null, '', '/reel/1');
    });
    await page.waitForTimeout(200);
    await expect(overlay).toHaveCount(0);
    // Facebook replaces the entry for each next reel.
    await page.evaluate(() => history.replaceState(null, '', '/reel/2'));
    await expect(overlay.getByRole('heading')).toHaveText('Keep scrolling videos?');
    await overlay.getByRole('button', { name: 'Back to feed' }).click();
    await expect(page).toHaveURL(FEED);
    await expect(overlay).toHaveCount(0);
    expect(await page.evaluate(() => [(window as unknown as { __loadMarker?: number }).__loadMarker, window.scrollY])).toEqual([1, 300]);
  });

  test('single-page navigation to a blocked section is caught', async ({ page }) => {
    await page.goto(FEED);
    await page.evaluate(() => history.pushState(null, '', '/watch/'));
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

  test('the colour changes at once, without frames around the page, and survives a reload', async ({ page }) => {
    await page.goto(FEED);
    const colors = () => page.evaluate(() => {
      const bg = (el: Element) => getComputedStyle(el).backgroundColor;
      const column = [...document.querySelectorAll('[role="main"] > div')].find((el) => el.querySelector('[data-focus="feed_story"]'))!;
      return { window: bg(document.documentElement), page: bg(column) };
    });
    const brown = await colors();
    expect(brown.window).not.toBe(brown.page);
    await page.getByRole('button', { name: 'Reading controls' }).click();
    await page.getByRole('radio', { name: 'Dark' }).check({ force: true });
    await page.getByRole('radio', { name: 'Grey' }).check({ force: true });
    await expect.poll(colors).toEqual({ window: 'rgb(22, 22, 22)', page: 'rgb(22, 22, 22)' });
    await page.getByRole('radio', { name: 'Blue' }).check({ force: true });
    await expect.poll(colors).toEqual({ window: 'rgb(15, 20, 25)', page: 'rgb(15, 20, 25)' });
    await page.reload();
    await expect.poll(colors).toEqual({ window: 'rgb(15, 20, 25)', page: 'rgb(15, 20, 25)' });
  });

  test("Facebook's own font can be chosen", async ({ page }) => {
    await page.goto(FEED);
    await page.evaluate(() => document.documentElement.style.setProperty('--font-family-default', 'Probe Font, sans-serif'));
    await page.getByRole('button', { name: 'Reading controls' }).click();
    await page.getByRole('combobox', { name: 'Font', exact: true }).selectOption({ label: 'Facebook’s own font' });
    await expect.poll(() => page.locator(text).first().evaluate((el) => getComputedStyle(el).fontFamily)).toBe('"Probe Font", sans-serif');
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

  test('the menu makes room for search results, and comes back after', async ({ page }) => {
    await page.setViewportSize({ width: 1600, height: 900 });
    await page.goto(FEED);
    const menu = page.getByRole('navigation', { name: 'Calmuse menu' });
    const refresh = page.getByRole('button', { name: 'Refresh feed' });
    const search = (open: boolean) => page.locator('[role="banner"] input[aria-label="Search Facebook"]').evaluate((el, value) => el.setAttribute('aria-expanded', value), String(open));
    await expect(menu).toBeVisible();
    await search(true);
    await expect(menu).toBeHidden();
    await expect(refresh).toBeHidden();
    await expect(page.getByRole('button', { name: 'Reading controls' })).toBeVisible();
    await search(false);
    await expect(menu).toBeVisible();
    await expect(refresh).toBeVisible();
  });

  test('a photo viewer keeps its side panel, and the page behind it does not scroll', async ({ page }) => {
    await page.goto(FEED);
    await expect(page.locator('.row > [role="complementary"]')).toBeHidden();
    await page.evaluate(() => {
      document.querySelector('.row')!.setAttribute('hidden', '');
      document.body.insertAdjacentHTML('beforeend', '<div role="dialog"><div role="main">Photo</div><div role="complementary" id="photo-panel">Caption and comments</div></div><div style="height:4000px"></div>');
    });
    await expect(page.locator('#photo-panel')).toBeVisible();
    await page.mouse.wheel(0, 800);
    await page.waitForTimeout(200);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
  });

  test('post text, "See more" and shelf titles share the reading size, whatever Facebook nests inside', async ({ page }) => {
    await page.goto(FEED);
    await page.evaluate(() => {
      document.querySelector('[data-focus="feed_story"]')!.insertAdjacentHTML('beforeend', `<div id="probe">
        <h3><div style="font-size:15px"><a>Shelf title</a></div></h3>
        <a style="font-size:13px" href="/groups/1/user/2/">Author</a>
        <div data-ad-rendering-role="story_message">
          <span dir="auto"><div><span style="font-size:15px"><b>Body</b></span><div role="button" style="font-weight:600">See more</div></div></span>
          <div style="font-size:30px"><div class="colored">Colored post</div></div>
        </div></div>`);
    });
    const size = (s: string) => page.locator(`#probe ${s}`).evaluate((el) => getComputedStyle(el).fontSize);
    expect(await Promise.all(['h3 a', 'b', '[role="button"]', '[href*="/user/"]', '.colored'].map(size))).toEqual(['20px', '20px', '20px', '15px', '30px']);
    expect(await page.locator('#probe [role="button"]').evaluate((el) => getComputedStyle(el).fontWeight)).toBe('400');
  });

  test('the name is quieter than the post and shares a line with the time until it is too long', async ({ page }) => {
    await page.goto(FEED);
    // The nesting of the header in the post-friend and post-group fixtures.
    await page.evaluate(() => {
      const header = (id: string, name: string) => `<div id="${id}" style="width:560px">
        <div style="display:flex;flex-direction:column">
          <div><span dir="ltr"><div><h4 style="font-weight:600"><span><a><b><span class="name">${name}</span></b></a></span></h4></div></span></div>
          <div><span dir="ltr" style="font-size:13px;line-height:16px"><div><span class="time">an hour ago</span></div></span></div>
        </div>
        <div data-ad-rendering-role="story_message"><span dir="auto" class="text">Post</span></div></div>`;
      document.querySelector('[data-focus="feed_story"]')!.insertAdjacentHTML('beforeend', header('short', 'Author') + header('long', 'Author with a very long name '.repeat(4)));
    });
    const look = (s: string) => page.locator(s).evaluate((el) => {
      const { fontSize, fontWeight, color } = getComputedStyle(el);
      return { fontSize, fontWeight, color };
    });
    const secondary = 'rgb(102, 85, 63)';
    expect(await look('#short .name')).toEqual({ fontSize: '15px', fontWeight: '500', color: secondary });
    expect(await look('#short .text')).toEqual({ fontSize: '20px', fontWeight: '400', color: 'rgb(58, 46, 33)' });
    const box = async (s: string) => (await page.locator(s).boundingBox())!;
    const [name, time] = [await box('#short .name'), await box('#short .time')];
    expect(time.x).toBeGreaterThan(name.x + name.width);
    expect(time.y).toBeLessThan(name.y + name.height);
    const [longName, wrapped] = [await box('#long .name'), await box('#long .time')];
    expect(wrapped.y).toBeGreaterThanOrEqual(longName.y + longName.height - 1);
    expect(wrapped.x).toBeCloseTo(longName.x, 0);
  });

  test('the post menu does not push the text away from the name', async ({ page }) => {
    await page.goto(FEED);
    // Facebook's sizes for this row, measured live: 12 px around it and a 36 px menu.
    await page.evaluate(() => {
      document.querySelector('[data-focus="feed_story"]')!.insertAdjacentHTML('beforeend', `<div id="probe">
        <div style="display:flex;align-items:flex-start;padding-top:12px;margin-bottom:12px">
          <div style="flex:1"><span dir="ltr"><h4 class="name" style="margin:0">Author</h4></span></div>
          <div style="display:flex;padding:8px 0"><div style="display:flex"><div class="menu" role="button" aria-haspopup="menu" aria-label="Actions for this post by Person" style="width:20px;height:20px"></div></div></div>
        </div>
        <div data-ad-rendering-role="story_message"><span dir="auto">Post</span></div></div>`);
    });
    const box = async (s: string) => (await page.locator(`#probe ${s}`).boundingBox())!;
    const [name, menu, text] = [await box('.name'), await box('.menu'), await box('[data-ad-rendering-role="story_message"]')];
    expect(Math.abs(text.y - (name.y + name.height) - 12)).toBeLessThan(1);
    expect(Math.abs(menu.y + menu.height / 2 - (name.y + name.height / 2))).toBeLessThan(1);
  });

  test('tooltips over a video are readable in both themes', async ({ page }) => {
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme });
      await page.goto(FEED);
      // Facebook styles these from the opposite theme to the page's.
      await page.evaluate(() => document.body.insertAdjacentHTML('beforeend', '<div class="__fb-dark-mode"><div role="tooltip" style="background:rgba(255,255,255,.8);color:#e3d2b6"><span style="color:var(--primary-text)">Pause</span></div></div>'));
      const [bg, fg] = await page.locator('[role="tooltip"]').evaluate((el) => [getComputedStyle(el).backgroundColor, getComputedStyle(el.firstElementChild!).color]);
      expect([bg, fg]).toEqual(colorScheme === 'dark' ? ['rgb(42, 33, 24)', 'rgb(227, 210, 182)'] : ['rgb(253, 247, 234)', 'rgb(58, 46, 33)']);
    }
  });

  test('Comment sits next to Like, however Facebook spreads the row', async ({ page }) => {
    await page.goto(FEED);
    // The nesting is from a problem report of 2026-12-23: a post with no reactions or comments.
    await page.evaluate(() => {
      const icon = '<i style="display:block;width:20px;height:20px"></i>';
      const part = (name: string) => `${icon}<div data-ad-rendering-role="${name}_button"></div>`;
      // Whether Like keeps its name after a reaction is not known, so the reacted row goes without it.
      const row = (id: string, like: string, rowStyle: string, cell: string) => `<div id="${id}"><div><div style="display:flex;width:600px;${rowStyle}">
        <div style="display:flex;${cell}"><div class="like" role="button" aria-label="${like} A's post">${id === 'reacted' ? icon : part('like')}</div><div role="button" aria-haspopup="dialog" aria-label="React to A's post" style="position:absolute"></div></div>
        <div style="${cell}"><div class="comment" role="button" aria-label="Comment on A's post">${part('comment')}</div></div>
        <div style="${cell}"><div class="share" role="button" aria-label="Share A's post">${part('share')}</div></div>
        <div></div></div></div></div>`;
      document.querySelector('[data-focus="feed_story"]')!.insertAdjacentHTML('beforeend',
        row('spread', 'React with Like to', 'justify-content:space-between', '') + row('grow', 'React with Like to', '', 'flex:1 1 0')
        + row('wide', 'React with Like to', '', 'width:50%') + row('reacted', 'Remove Love from', 'justify-content:space-between', ''));
    });
    for (const id of ['spread', 'grow', 'wide', 'reacted']) {
      const [row, like, comment] = await Promise.all(['> div > div', '.like i', '.comment i'].map(async (s) => (await page.locator(`#${id} ${s}`).boundingBox())!));
      expect(like!.x, id).toBe(row!.x);
      expect(comment!.x - like!.x, id).toBe(44);
      expect(comment!.y, id).toBe(like!.y);
      await expect(page.locator(`#${id} .share`)).toBeHidden();
    }
  });

  test('comments under a post go as one block, and counts stay hidden after reacting', async ({ page }) => {
    await page.goto(FEED);
    await page.evaluate(() => {
      document.querySelector('[data-focus="feed_story"]')!.insertAdjacentHTML('beforeend', `<div id="probe"><div>
        <div class="buttons"><div><div role="button" aria-label="Remove Love from A's post"><i>icon</i><span dir="auto">129</span></div><div role="button" aria-haspopup="dialog" aria-label="React to A's post"></div></div><div role="button" aria-label="Comment on A's post">icon<div data-ad-rendering-role="comment_button"></div></div></div>
        <div class="comments"><div><div role="button">View more comments</div></div><div role="article">A comment</div></div>
      </div></div>`);
    });
    const probe = page.locator('#probe');
    await expect(probe.locator('.buttons i')).toBeVisible();
    await expect(probe.getByText('129')).toBeHidden();
    await expect(probe.getByText('View more comments')).toBeHidden();
  });

  test('a live post shows no divider, comment box or pinned comment under its buttons', async ({ page }) => {
    await page.goto(FEED);
    await page.evaluate(() => {
      document.querySelector('[data-focus="feed_story"]')!.insertAdjacentHTML('beforeend', `<div id="probe"><div>
        <div class="buttons"><div role="button" aria-label="Comment on A's live video">icon<div data-ad-rendering-role="comment_button"></div></div></div>
        <div style="height:1px"></div>
        <div><i>me</i><form><div contenteditable="true"></div></form></div>
        <div><div><div>Pinned comment</div><div role="article">A comment</div></div></div>
      </div></div>`);
    });
    expect(await page.locator('#probe > div > div').evaluateAll((els) => els.map((e) => e.getClientRects().length > 0))).toEqual([true, false, false, false]);
  });

  test('a group post lines up its author and time', async ({ page }) => {
    await page.goto(FEED);
    await page.evaluate(() => {
      document.querySelector('[data-focus="feed_story"]')!.insertAdjacentHTML('beforeend', `<span id="probe" dir="ltr" style="font-size:13px;line-height:16px"><div style="display:flex">
        <span><a href="/groups/1/user/2/"><span style="font-size:13px">Author<i style="display:inline-block"></i></span></a></span>
        <span class="time">an hour ago<i style="display:inline-block"></i></span></div></span>`);
    });
    // An empty inline-block sits on the text baseline.
    const [author, time] = await page.locator('#probe i').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().bottom));
    expect(Math.abs(author! - time!)).toBeLessThan(0.6);
    expect(await page.locator('#probe a span').evaluate((el) => getComputedStyle(el).fontSize)).toBe('15px');
  });

  test('stays off outside Home feeds', async ({ page }) => {
    await page.goto(`${FB}/groups/feed/`);
    await expect(page.locator('html')).toHaveAttribute('data-cm-theme', 'light');
    await expect(page.locator('html')).not.toHaveAttribute('data-cm-reading');
    await expect(page.locator('#calmuse-shell')).toHaveCount(0);
  });
});

test.describe('problem report', () => {
  /** Opens the panel the way the popup button does. A real popup is not a tab; here it is, so it cannot be the active one. */
  async function openReporter(page: Page, popup: () => Promise<Page>) {
    const p = await popup();
    await p.evaluate(async (url) => {
      const [tab] = await chrome.tabs.query({ url });
      await chrome.tabs.sendMessage(tab!.id!, { type: 'report' });
    }, 'https://*.facebook.com/*');
    await p.close();
    await page.bringToFront();
    await expect(page.getByRole('dialog', { name: 'Report a problem' })).toBeVisible();
  }
  const readReport = async (page: Page) => JSON.parse(await page.getByRole('textbox', { name: 'Report', exact: true }).inputValue());

  test('a leaked ad is picked with one click that does not reach the page, then saved', async ({ page, popup }) => {
    // A feed Calmuse does not recognize at all: the case a report is for.
    const html = feedPage(['post-friend', 'ad-in-feed']).replaceAll('data-focus="feed_story"', '');
    await page.route(FEED, (route) => route.fulfill({ contentType: 'text/html; charset=utf-8', body: html }));
    await page.goto(FEED);
    await openReporter(page, popup);
    await page.getByRole('button', { name: 'Something should be hidden' }).click();

    const author = page.locator('.unit[data-name="ad-in-feed"] h4 a').first();
    await author.scrollIntoViewIfNeeded();
    const box = (await author.boundingBox())!;
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    expect(page.url()).toBe(FEED);

    const report = await readReport(page);
    expect(report.problem).toBe('shouldBeHidden');
    expect(report.hooks['[data-focus="feed_story"]']).toBe('0 on page, 0 in picked');
    expect(report.picked).toMatchObject({ hiddenBy: 'not hidden by the feed filter' });
    // The whole ad is picked, not only its header.
    expect(report.html.picked).toContain('Comment on Person');
    expect(report.picked).toMatchObject({ decision: 'sponsored', adLinkFound: true });
    await page.getByRole('button', { name: 'Larger area' }).click();
    expect((await readReport(page)).html.picked.length).toBeGreaterThan(report.html.picked.length);

    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Save file' }).click();
    const file = await download;
    expect(file.suggestedFilename()).toMatch(/^calmuse-report-[\d-]+\.txt$/);
    expect(JSON.parse(readFileSync(await file.path(), 'utf8')).calmuseReport).toBe(1);
  });

  test('hidden posts come back while picking, and hide again afterwards', async ({ page, popup }) => {
    await page.goto(FEED);
    const ad = page.locator('.unit[data-name="ad-in-feed"]');
    await expect(ad).toBeHidden();
    await openReporter(page, popup);
    await page.getByRole('button', { name: 'Something should not be hidden' }).click();
    await expect(ad).toBeVisible();
    const heading = ad.locator('h4').first();
    await heading.scrollIntoViewIfNeeded();
    const box = (await heading.boundingBox())!;
    await page.mouse.click(box.x + 5, box.y + 5);
    expect((await readReport(page)).picked).toMatchObject({ decision: 'sponsored', hiddenBy: 'sponsored' });
    await expect(ad).toBeHidden();
    await page.keyboard.press('Escape');
    await expect(page.locator('#calmuse-report')).toHaveCount(0);
  });

  test('a broken page is reported without picking, and can be copied', async ({ page, popup, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto(FEED);
    await openReporter(page, popup);
    await page.getByRole('button', { name: 'The page looks broken' }).click();
    await expect(page.getByRole('button', { name: 'Larger area' })).toBeHidden();
    await page.getByRole('button', { name: 'Copy' }).click();
    await expect(page.getByText('Copied.')).toBeVisible();
    expect(JSON.parse(await page.evaluate(() => navigator.clipboard.readText())).problem).toBe('pageBroken');
  });
});

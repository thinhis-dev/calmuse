import { beforeEach, describe, expect, it } from 'vitest';
import { applySettings, ATTR_HIDDEN, showAttribute } from '../src/content/apply-settings.ts';
import { generateHideCss } from '../src/content/hide-css.ts';
import { DEFAULT_SETTINGS, HIDE_RULES, type HideRule, type Settings } from '../src/shared/settings.ts';
import { buildContentCss } from '../scripts/content-css.ts';
import { mountPage } from './helpers/fixtures.ts';

/** True when the element or any ancestor is display: none (computed display is not inherited). */
const hidden = (el: Element | null) => {
  expect(el, 'element exists in the fixture').not.toBeNull();
  for (let e: Element | null = el; e; e = e.parentElement) if (getComputedStyle(e).display === 'none') return true;
  return false;
};
const $ = (s: string) => document.querySelector(s);

/** One element per rule, found in the live fixtures. */
const TARGETS: Partial<Record<HideRule, () => Element | null>> = {
  leftRail: () => $('[role="navigation"][aria-label="Shortcuts"]'),
  navTabs: () => $('[role="banner"] a[aria-label="Reels"]'),
  appMenu: () => $('[aria-label="Facebook menu"]'),
  notifications: () => $('[aria-label="Notifications"]'),
  accountMenu: () => $('[aria-label="Account, your profile"]'),
  logo: () => $('[role="banner"] a[aria-label="Facebook"]'),
  composer: () => $('[role="region"]:has([aria-label="Photo/video"])'),
  stories: () => $('[role="region"][aria-label="Stories"]'),
  shareButton: () => $('[aria-label^="Share "][aria-label*="post"]'),
  sponsored: () => $('[aria-label$="sponsored content"]'),
};

const OFF = { ...DEFAULT_SETTINGS, readingLayout: false };
const PAGE = { prefersDark: false, onFeed: true };

function setup(settings: Settings = structuredClone(OFF) as Settings) {
  mountPage(['post-friend', 'post-group']);
  const style = document.createElement('style');
  style.textContent = buildContentCss();
  document.head.replaceChildren(style);
  applySettings(settings, PAGE);
}

describe('generated hide CSS', () => {
  it('guards every static rule with its opt-out attribute', () => {
    const css = generateHideCss();
    for (const rule of Object.keys(TARGETS) as HideRule[]) expect(css).toContain(`html:not([${showAttribute(rule)}])`);
  });

  it('uses no generated Facebook class names', () => {
    expect(buildContentCss()).not.toMatch(/\.x[0-9a-z]{5,8}\b/);
  });
});

describe('hide rules on live fixtures', () => {
  beforeEach(() => setup());

  for (const [rule, target] of Object.entries(TARGETS) as [HideRule, () => Element | null][]) {
    it(`${rule} is hidden by default`, () => {
      expect(hidden(target())).toBe(true);
    });

    it(`${rule} comes back when switched off, with no reload`, () => {
      applySettings({ ...OFF, hide: { ...DEFAULT_SETTINGS.hide, [rule]: false } }, PAGE);
      expect(hidden(target())).toBe(false);
    });
  }

  it('keeps Home and Messenger in the top bar', () => {
    expect(hidden($('[role="banner"] a[aria-label="Home"]'))).toBe(false);
    expect(hidden($('[role="button"][aria-label="Messenger"]'))).toBe(false);
    expect(hidden($('input[aria-label="Search Facebook"]'))).toBe(false);
  });

  it('hides the notifications with their badge when something is unread', () => {
    // Facebook puts the count in the label, as seen on 2026-12-25.
    const buttons = document.querySelectorAll('[aria-label="Notifications"]');
    for (const button of buttons) button.setAttribute('aria-label', 'Notifications, 1 unread');
    buttons[0]!.insertAdjacentHTML('beforeend', '<span id="badge">1</span>');
    expect(hidden($('#badge'))).toBe(true);
    expect(hidden($('[role="button"][aria-label="Messenger"]'))).toBe(false);
  });

  it('hides all four section tabs but not Home', () => {
    for (const label of ['Reels', 'Marketplace', 'Groups', 'Gaming']) {
      expect(hidden($(`[role="banner"] a[aria-label="${label}"]`)), label).toBe(true);
    }
  });

  it('never hides the feed or post content along with the composer', () => {
    expect(hidden($('[role="main"]'))).toBe(false);
    expect(hidden($('.feed-list'))).toBe(false);
    for (const h4 of document.querySelectorAll('[role="main"] h4')) expect(hidden(h4)).toBe(false);
  });

  it('hides units the feed filter marked, and only outlines them in debug mode', () => {
    const unit = $('.feed-list > *')!;
    unit.setAttribute(ATTR_HIDDEN, 'sponsored');
    expect(hidden(unit)).toBe(true);
    applySettings({ ...OFF, debug: true }, PAGE);
    expect(hidden(unit)).toBe(false);
  });
});

describe('reading layout', () => {
  beforeEach(() => setup());

  it('hides counts, the reaction summary and the right column only when on', () => {
    const count = $('[role="main"] [aria-label^="Comment on "] span[dir="auto"]');
    const summary = $('[role="toolbar"][aria-label="See who reacted to this"]');
    const rail = $('[role="complementary"]');
    expect([hidden(count), hidden(summary), hidden(rail)]).toEqual([false, false, false]);
    applySettings({ ...DEFAULT_SETTINGS }, PAGE);
    expect([hidden(count), hidden(summary), hidden(rail)]).toEqual([true, true, true]);
  });

  it('replaces the logo, tab bar, left columns and Messenger button with the Calmuse menu', () => {
    const targets = ['[role="banner"] a[aria-label="Facebook"]', '[role="banner"] a[aria-label="Home"]', '[role="navigation"][aria-label="Shortcuts"]', '[role="button"][aria-label="Messenger"]'];
    applySettings({ ...DEFAULT_SETTINGS, hide: { ...DEFAULT_SETTINGS.hide, logo: false, leftRail: false } }, PAGE);
    for (const sel of targets) expect(hidden($(sel)), sel).toBe(true);
    expect(hidden($('input[aria-label="Search Facebook"]'))).toBe(false);
  });

  it('keeps the tab bar when the user chose to show the tabs', () => {
    applySettings({ ...DEFAULT_SETTINGS, hide: { ...DEFAULT_SETTINGS.hide, navTabs: false } }, PAGE);
    expect(hidden($('[role="banner"] a[aria-label="Groups"]'))).toBe(false);
  });

  it("hides the author's picture but never the author, text or photos", () => {
    applySettings({ ...DEFAULT_SETTINGS }, PAGE);
    expect(hidden($('[data-focus="feed_story"] svg:has(> mask)'))).toBe(true);
    for (const sel of ['h3, h4', 'img', '[data-ad-rendering-role="story_message"]']) {
      for (const el of document.querySelectorAll(`[data-focus="feed_story"] :is(${sel})`)) if (!el.closest('[role="toolbar"]')) expect(hidden(el), sel).toBe(false);
    }
  });

  it('hides pictures and counts when Facebook leaves out aria-posinset, but not in an opened post', () => {
    for (const el of document.querySelectorAll('[aria-posinset]')) el.removeAttribute('aria-posinset');
    const count = '[aria-label^="Comment on "] span[dir="auto"]';
    const story = $(`[data-focus="feed_story"]:has(${count})`)!;
    const dialog = document.createElement('div');
    dialog.setAttribute('role', 'dialog');
    dialog.append(story.cloneNode(true));
    document.body.append(dialog);
    applySettings({ ...DEFAULT_SETTINGS }, PAGE);
    expect(hidden(story.querySelector(count))).toBe(true);
    expect(hidden($('[data-focus="feed_story"] svg:has(> mask)'))).toBe(true);
    expect(hidden(dialog.querySelector(count))).toBe(false);
  });

  it.each(['React with Like to', 'Remove Love from'])('hides the notice and the comments when the author limited who can comment (%s)', (like) => {
    // No Comment button. The nesting is from a problem report of 2026-12-23.
    $('[data-focus="feed_story"]')!.insertAdjacentHTML('beforeend', `<div id="limited"><div>
      <div class="row"><div><div>
        <div><div role="button" aria-label="${like} A's post"><i></i></div><div role="button" aria-haspopup="dialog" aria-label="React to A's post"><svg></svg></div></div>
        <div><div role="button" aria-label="Share A's post, 483 shares"><i></i><div data-ad-rendering-role="share_button"></div></div></div>
        <div><span role="toolbar" aria-label="See who reacted to this"></span></div>
      </div></div></div>
      <div class="notice"><div></div><div><div><svg></svg></div><div><span dir="auto">A limited who can comment on this post.</span></div></div></div>
      <div class="comments"><div></div><div><div role="button"><span dir="auto">View more comments</span></div></div>
        <div><div role="article">A comment</div><div role="button"><span dir="auto">View 9 replies</span></div></div></div>
    </div></div>`);
    applySettings({ ...DEFAULT_SETTINGS, hide: { ...DEFAULT_SETTINGS.hide, shareButton: false } }, PAGE);
    expect(['.notice', '.comments'].map((s) => hidden($(`#limited ${s}`)))).toEqual([true, true]);
    for (const el of document.querySelectorAll('#limited .row [role="button"]')) expect(hidden(el), el.ariaLabel ?? '').toBe(false);
  });

  it('keeps "See all" in a "People you may know" shelf the reader switched on', () => {
    mountPage(['pymk-shelf']);
    applySettings({ ...DEFAULT_SETTINGS }, PAGE);
    const seeAll = [...document.querySelectorAll('[data-focus="feed_story"] span')].find((e) => e.textContent === 'See all');
    expect(hidden(seeAll ?? null)).toBe(false);
  });

  it('keeps the Like and Comment buttons usable', () => {
    applySettings({ ...DEFAULT_SETTINGS }, PAGE);
    expect(hidden($('[role="main"] [aria-label^="React with Like"]'))).toBe(false);
    expect(hidden($('[role="main"] [aria-label^="Comment on "]'))).toBe(false);
  });
});

describe('in another language', () => {
  /** The parts of the English page, found before every label on it is replaced. */
  function translatedPage(settings: Settings, find: () => (Element | null)[]) {
    setup(settings);
    const parts = find();
    for (const el of document.body.querySelectorAll('[aria-label]')) el.setAttribute('aria-label', 'Nhãn');
    return parts;
  }

  for (const [rule, target] of Object.entries(TARGETS) as [HideRule, () => Element | null][]) {
    it(`${rule} is hidden, and comes back when switched off`, () => {
      const [el] = translatedPage(structuredClone(OFF) as Settings, () => [target()]);
      expect(hidden(el!)).toBe(true);
      applySettings({ ...OFF, hide: { ...DEFAULT_SETTINGS.hide, [rule]: false } }, PAGE);
      expect(hidden(el!)).toBe(false);
    });
  }

  it('the reading layout hides the same things and keeps the same buttons', () => {
    const gone = ['[aria-label="Messenger"]', '[aria-label="Home"]', 'svg:has(> mask)', '[role="main"] [aria-label^="Comment on "] span[dir="auto"]', '[aria-label="See who reacted to this"]', '[aria-label^="Hide post by "]'];
    const kept = ['[aria-label="Search Facebook"]', '[role="main"] [aria-label^="React with Like"]', '[role="main"] [aria-label^="Comment on "]', '[aria-label^="Actions for this post by "]'];
    const parts = translatedPage({ ...DEFAULT_SETTINGS }, () => [...gone, ...kept].map($));
    expect(parts.map(hidden)).toEqual([...gone.map(() => true), ...kept.map(() => false)]);
  });
});

describe('the "New message" button', () => {
  // The icon as Facebook drew it on 2026-12-25, in both English and Vietnamese.
  const pencil = '<div role="button" class="pencil"><svg viewBox="0 0 20 20"><path fill-rule="evenodd" d="M17.99.93a1.75 1.75 0 0 0-2.48.005l-9.148 9.224"></path></svg></div>';

  it('is hidden outside the page and its dialogs, and only when switched on', () => {
    setup();
    document.body.insertAdjacentHTML('beforeend', `<div id="corner">${pencil}</div><div role="dialog">${pencil}</div>`);
    expect([hidden($('#corner .pencil')), hidden($('[role="dialog"] .pencil'))]).toEqual([true, false]);
    applySettings({ ...OFF, hide: { ...DEFAULT_SETTINGS.hide, newMessageButton: false } }, PAGE);
    expect(hidden($('#corner .pencil'))).toBe(false);
  });
});

describe('the post box', () => {
  it('is told apart from a comment box, which has a photo button too', () => {
    setup();
    $('[role="main"]')!.insertAdjacentHTML('beforeend', '<div id="comment"><form><span></span><input type="file"><div role="button">Photo</div></form></div>');
    expect(hidden($('#comment form'))).toBe(false);
  });
});

describe('every rule has a switch', () => {
  it('maps all 13 settings keys to attributes', () => {
    expect(new Set(HIDE_RULES.map(showAttribute)).size).toBe(13);
  });
});

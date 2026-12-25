import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ATTR_HIDDEN } from '../src/content/apply-settings.ts';
import { FeedFilter, resolveUnits } from '../src/content/feed-filter.ts';
import { DEFAULT_SETTINGS, type Settings } from '../src/shared/settings.ts';
import { fixture } from './helpers/fixtures.ts';

const settings = (hide: Partial<Settings['hide']> = {}, debug = false): Settings =>
  ({ ...structuredClone(DEFAULT_SETTINGS), hide: { ...DEFAULT_SETTINGS.hide, ...hide }, debug }) as Settings;

const UNITS = ['post-friend', 'reels-shelf', 'post-group', 'ad-in-feed', 'pymk-shelf', 'unit-emptied', 'ad-in-feed-carousel'];

function mountFeed(names = UNITS) {
  document.body.innerHTML = `<div role="main"><div class="list">${names.map((n) => `<div class="unit" data-name="${n}">${fixture(n)}</div>`).join('')}</div></div>`;
}

const unit = (name: string) => document.querySelector(`.unit[data-name="${name}"]`)!;
const hiddenNames = () => [...document.querySelectorAll(`.unit[${ATTR_HIDDEN}]`)].map((u) => `${u.getAttribute('data-name')}:${u.getAttribute(ATTR_HIDDEN)}`);

describe('resolveUnits', () => {
  it('maps each marker to the child of the list that holds every unit', () => {
    mountFeed();
    const markers = [...document.querySelectorAll('[aria-posinset][data-focus="feed_story"]')];
    const units = [...resolveUnits(markers).keys()];
    expect(units.every((u) => u.classList.contains('unit'))).toBe(true);
  });

  it('uses the marker itself when only one unit exists', () => {
    mountFeed(['post-friend']);
    const marker = document.querySelector('[aria-posinset]')!;
    expect([...resolveUnits([marker]).keys()]).toEqual([marker]);
  });
});

describe('FeedFilter', () => {
  beforeEach(() => mountFeed());

  it('hides shelves and ads, keeps posts and emptied units', () => {
    new FeedFilter(settings()).scan();
    expect(hiddenNames()).toEqual(['reels-shelf:reelsShelf', 'ad-in-feed:sponsored', 'pymk-shelf:peopleYouMayKnow', 'ad-in-feed-carousel:sponsored']);
  });

  it('releases units when a rule is switched off and hides them again when on', () => {
    const filter = new FeedFilter(settings());
    filter.scan();
    filter.update(settings({ sponsored: false }));
    expect(hiddenNames()).toEqual(['reels-shelf:reelsShelf', 'pymk-shelf:peopleYouMayKnow']);
    filter.update(settings());
    expect(hiddenNames()).toHaveLength(4);
  });

  it('hides an ad that was first judged before all of it had loaded', () => {
    const filter = new FeedFilter(settings());
    // The heading alone makes a unit worth judging; the author's part marks it as a post.
    const author = unit('ad-in-feed').querySelector('[data-ad-rendering-role="profile_name"]')!;
    author.removeAttribute('data-ad-rendering-role');
    filter.scan();
    expect(unit('ad-in-feed').hasAttribute(ATTR_HIDDEN)).toBe(false);
    author.setAttribute('data-ad-rendering-role', 'profile_name');
    filter.scan();
    expect(unit('ad-in-feed').getAttribute(ATTR_HIDDEN)).toBe('sponsored');
  });

  it('judges a unit again when Facebook reuses its node for other content', () => {
    const filter = new FeedFilter(settings());
    filter.scan();
    const reused = unit('post-friend');
    reused.innerHTML = fixture('pymk-shelf');
    filter.scan();
    expect(reused.getAttribute(ATTR_HIDDEN)).toBe('peopleYouMayKnow');
    reused.innerHTML = fixture('post-group');
    filter.scan();
    expect(reused.hasAttribute(ATTR_HIDDEN)).toBe(false);
  });

  it('judges an emptied unit once it is filled', () => {
    const filter = new FeedFilter(settings());
    filter.scan();
    const virtual = unit('unit-emptied');
    expect(virtual.hasAttribute(ATTR_HIDDEN)).toBe(false);
    virtual.innerHTML = fixture('ad-in-feed');
    filter.scan();
    expect(virtual.getAttribute(ATTR_HIDDEN)).toBe('sponsored');
  });

  it('logs decisions and unknown shelves in debug mode only', () => {
    const debug = vi.spyOn(console, 'debug').mockImplementation(() => {});
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    unit('post-friend').insertAdjacentHTML('beforeend', '<div aria-posinset="99" data-focus="feed_story"><h3>Suggested groups</h3></div>');
    new FeedFilter(settings()).scan();
    expect(debug).not.toHaveBeenCalled();

    mountFeed(['post-friend', 'reels-shelf']);
    unit('post-friend').innerHTML = '<div aria-posinset="1" data-focus="feed_story"><h3>Suggested groups</h3></div>';
    new FeedFilter(settings({}, true)).scan();
    expect(debug.mock.calls.some((c) => String(c[1]).includes('reelsShelf'))).toBe(true);
    expect(warn.mock.calls.some((c) => String(c[1]).includes('unrecognized shelf "Suggested groups"'))).toBe(true);
    debug.mockRestore();
    warn.mockRestore();
  });

  it('hides the same units when Facebook leaves out aria-posinset', () => {
    mountFeed([...UNITS, 'ad-in-feed-no-position']);
    for (const el of document.querySelectorAll('[aria-posinset]')) el.removeAttribute('aria-posinset');
    new FeedFilter(settings()).scan();
    expect(hiddenNames()).toEqual([
      'reels-shelf:reelsShelf',
      'ad-in-feed:sponsored',
      'pymk-shelf:peopleYouMayKnow',
      'ad-in-feed-carousel:sponsored',
      'ad-in-feed-no-position:sponsored',
    ]);
  });

  it('leaves a post opened in a dialog alone', () => {
    document.body.innerHTML = `<div role="dialog"><div role="main">${fixture('ad-in-feed')}${fixture('post-friend')}</div></div>`;
    new FeedFilter(settings()).scan();
    expect(document.querySelector(`[${ATTR_HIDDEN}]`)).toBeNull();
  });

  it('does nothing before the main column exists', () => {
    document.body.innerHTML = '';
    expect(() => new FeedFilter(settings()).scan()).not.toThrow();
  });
});

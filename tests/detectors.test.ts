import { describe, expect, it } from 'vitest';
import { detect, isFilled, isSponsoredPost, untaggedTrackingLink, unitSignature } from '../src/content/detectors.ts';
import { normalizeLabel } from '../src/shared/text.ts';
import { fixture, fixtureElement } from './helpers/fixtures.ts';
import { inAnotherLanguage } from './helpers/other-language.ts';

describe('normalizeLabel', () => {
  it('removes zero-width characters and collapses whitespace', () => {
    expect(normalizeLabel('Sponsored\u200B')).toBe('Sponsored');
    expect(normalizeLabel('\uFEFF  People \n you\u200C  may know ')).toBe('People you may know');
    expect(normalizeLabel(null)).toBe('');
    expect(normalizeLabel(undefined)).toBe('');
  });
});

describe('detect (live fixtures, 2026-12-21)', () => {
  const cases: [string, ReturnType<typeof detect>][] = [
    ['reels-shelf', 'reelsShelf'],
    ['pymk-shelf', 'peopleYouMayKnow'],
    ['ad-in-feed', 'sponsored'],
    ['ad-in-feed-carousel', 'sponsored'],
    ['ad-in-feed-message', 'sponsored'],
    ['ad-in-feed-text-label', 'sponsored'],
    ['ad-in-feed-no-position', 'sponsored'],
    ['post-friends-feed', null],
    ['post-friend', null],
    ['post-group', null],
  ];
  for (const [name, expected] of cases) {
    it(`${name} → ${expected ?? 'kept'}`, () => {
      const unit = fixtureElement(name);
      expect(isFilled(unit)).toBe(true);
      expect(detect(unit)).toBe(expected);
    });

    it(`${name} in another language → ${expected ?? 'kept'}`, () => {
      const unit = document.createElement('div');
      unit.innerHTML = inAnotherLanguage(fixture(name));
      expect(detect(unit)).toBe(expected);
    });
  }

  it('skips an emptied virtual unit', () => {
    const unit = fixtureElement('unit-emptied');
    expect(isFilled(unit)).toBe(false);
    expect(detect(unit)).toBeNull();
  });
});

describe('sponsored signal', () => {
  it('ads have a tracking link without __tn__; ordinary posts have none', () => {
    for (const ad of ['ad-in-feed', 'ad-in-feed-carousel', 'ad-in-feed-message', 'ad-in-feed-text-label']) expect(untaggedTrackingLink(fixtureElement(ad)), ad).not.toBeNull();
    for (const post of ['post-friend', 'post-group', 'post-friends-feed']) expect(untaggedTrackingLink(fixtureElement(post)), post).toBeNull();
  });

  it("needs an author's part, so shelves are never judged as ads", () => {
    const ad = fixtureElement('ad-in-feed');
    expect(isSponsoredPost(ad)).toBe(true);
    ad.querySelector('[data-ad-rendering-role="profile_name"]')!.removeAttribute('data-ad-rendering-role');
    expect(isSponsoredPost(ad)).toBe(false);
  });

  it("flips when a post's permalink loses its __tn__ (and back)", () => {
    const post = fixtureElement('post-friend');
    const link = post.querySelector('a[href*="__tn__=%2CO%2CP-R"]')!;
    const href = link.getAttribute('href')!;
    link.setAttribute('href', href.replace(/&__tn__=[^&]*/, ''));
    expect(isSponsoredPost(post)).toBe(true);
    link.setAttribute('href', href);
    expect(isSponsoredPost(post)).toBe(false);
  });

  it('does not depend on how the label is drawn (SVG glyphs or shuffled letters)', () => {
    const ad = fixtureElement('ad-in-feed');
    ad.querySelectorAll('svg').forEach((svg) => svg.replaceWith('p\u034Fr\u034Fs\u034Fn\u034Fo\u034FS\u034Fd'));
    expect(isSponsoredPost(ad)).toBe(true);
  });
});

describe('reels shelf without a title', () => {
  it('matches three or more reel links in a shelf, never in a post', () => {
    const unit = document.createElement('div');
    unit.innerHTML = '<h3>Something</h3>' + '<a href="/reel/1"></a>'.repeat(3);
    expect(detect(unit)).toBe('reelsShelf');
    // On the chronological feeds a friend's post has an h3 author, like a shelf title.
    unit.insertAdjacentHTML('afterbegin', '<div data-ad-rendering-role="profile_name"></div>');
    expect(detect(unit)).toBeNull();
  });
});

describe('chronological feed posts (h3 author)', () => {
  it('keeps a Friends-feed post, even one whose author is named like a shelf', () => {
    const post = fixtureElement('post-friends-feed');
    expect(post.querySelector('h4')).toBeNull();
    expect(post.querySelector('h3')).not.toBeNull();
    expect(detect(post)).toBeNull();
    post.querySelector('h3')!.textContent = 'People you may know';
    expect(detect(post)).toBeNull();
  });
});

describe('unitSignature', () => {
  it('changes when a reused node shows different content', () => {
    const unit = fixtureElement('post-friend');
    const before = unitSignature(unit);
    unit.querySelector('h4')!.textContent = 'Someone else';
    expect(unitSignature(unit)).not.toBe(before);
  });
});

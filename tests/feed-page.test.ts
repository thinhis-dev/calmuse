import { describe, expect, it } from 'vitest';
import { FeedPage } from '../src/content/feed-page.ts';

const FEED = '<div role="main"><div aria-posinset="1" data-focus="feed_story"></div></div>';

describe('FeedPage', () => {
  it('stays on while a post or photo is open over the feed, and ends when the feed is gone', () => {
    document.body.innerHTML = FEED;
    const page = new FeedPage();
    expect(page.isShown('/')).toBe(true);
    expect(page.isShown('/photo')).toBe(true);
    document.body.innerHTML = '<div role="main"></div>';
    expect(page.isShown('/groups/feed/')).toBe(false);
  });

  it('is off on a page opened directly, even one with posts', () => {
    document.body.innerHTML = FEED;
    expect(new FeedPage().isShown('/groups/feed/')).toBe(false);
  });
});

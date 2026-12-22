import { isHomePath } from '../shared/urls.ts';
import { FEED_STORY, MAIN } from './selectors.ts';

/**
 * Says whether a Home feed is on screen. Opening a post or photo changes the URL
 * while the feed stays loaded behind it, so the path alone is not enough: leaving
 * the reading layout there would reflow the feed and lose the reader's place.
 */
export class FeedPage {
  private feed: Element | null = null;
  private readonly doc: Document;

  constructor(doc: Document = document) {
    this.doc = doc;
  }

  isShown(pathname: string): boolean {
    if (isHomePath(pathname)) {
      if (!this.feed?.isConnected) this.feed = this.doc.querySelector(`${MAIN}:has(${FEED_STORY})`);
      return true;
    }
    if (!this.feed?.isConnected) this.feed = null;
    return this.feed !== null;
  }
}

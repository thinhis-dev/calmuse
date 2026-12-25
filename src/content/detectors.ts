import { FILLED_UNIT_MARK, POST_AUTHOR, REEL_LINK, SHELF_TITLE, SUGGESTED_PERSON_LINK, TRACKING_LINK } from './selectors.ts';
import { normalizeLabel } from '../shared/text.ts';

export type FeedRule = 'sponsored' | 'reelsShelf' | 'peopleYouMayKnow';

/** Virtualized units far from view are emptied; detectors only judge filled ones. */
export function isFilled(unit: Element): boolean {
  return unit.querySelector(FILLED_UNIT_MARK) !== null;
}

export function shelfTitle(unit: Element): string {
  return normalizeLabel(unit.querySelector(SHELF_TITLE)?.textContent);
}

/**
 * A tracking link with no `__tn__`. On ads this is the "Sponsored"/"Ad" subtitle
 * link; every ordinary post's tracking links (author, permalink, media) carry `__tn__`.
 */
export function untaggedTrackingLink(unit: Element): Element | null {
  for (const a of unit.querySelectorAll(TRACKING_LINK)) {
    if (!/[?&]__tn__=/.test(a.getAttribute('href') ?? '')) return a;
  }
  return null;
}

/**
 * Ads cannot be found by text: Facebook draws the "Sponsored" label as SVG glyphs
 * or as shuffled letters with invisible joiners. The structural signal holds for
 * both: the ad's subtitle link has a `__cft__` token but no `__tn__`.
 * Evidence (2026-12-21): 17 ads and over 200 posts; see docs/selector-recon.md.
 */
export function isSponsoredPost(unit: Element): boolean {
  return isPost(unit) && untaggedTrackingLink(unit) !== null;
}

/** A post or ad (it has an author), as opposed to a shelf of suggestions. */
export function isPost(unit: Element): boolean {
  return unit.querySelector(POST_AUTHOR) !== null;
}

/** This many links of one kind say what a shelf holds. Its title is in the reader's language. */
const SHELF_LINKS = 3;

export function isReelsShelf(unit: Element): boolean {
  return !isPost(unit) && unit.querySelectorAll(REEL_LINK).length >= SHELF_LINKS;
}

export function isPeopleYouMayKnow(unit: Element): boolean {
  return !isPost(unit) && unit.querySelectorAll(SUGGESTED_PERSON_LINK).length >= SHELF_LINKS;
}

/** The rule that matches a filled unit, or null for a post to keep. */
export function detect(unit: Element): FeedRule | null {
  if (isReelsShelf(unit)) return 'reelsShelf';
  if (isPeopleYouMayKnow(unit)) return 'peopleYouMayKnow';
  if (isSponsoredPost(unit)) return 'sponsored';
  return null;
}

/**
 * Changes when Facebook reuses a unit node for different content, so a cached
 * verdict is only trusted while the unit still shows the same thing.
 */
export function unitSignature(unit: Element): string {
  const heading = unit.querySelector(FILLED_UNIT_MARK)?.textContent ?? '';
  const tracking = unit.querySelectorAll(TRACKING_LINK);
  // Every fact detect() uses belongs here: a unit judged while still loading must be judged again.
  return `${heading}\u0000${isPost(unit)}\u0000${unit.querySelectorAll(REEL_LINK).length}\u0000${unit.querySelectorAll(SUGGESTED_PERSON_LINK).length}\u0000${tracking.length}\u0000${untaggedTrackingLink(unit)?.getAttribute('href') ?? ''}`;
}

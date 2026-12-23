/**
 * Every Facebook selector Calmuse uses, in one place. Evidence and dates for each
 * one are in docs/selector-recon.md; re-check there when something leaks through.
 *
 * Rules: use role, aria-label, href patterns and structure only. Never use
 * Facebook's generated class names (such as `x1n2onr6`): they change with every deploy.
 */
import type { HideRule } from '../shared/settings.ts';

/** Fixed page chrome hidden by CSS at document_start, keyed by the setting that controls it. */
export const STATIC_HIDE_SELECTORS: Readonly<Partial<Record<HideRule, readonly string[]>>> = {
  leftRail: ['[role="navigation"][aria-label="Shortcuts"]'],
  navTabs: [
    // The tab list keeps Home; the feed tabs (filter=…&sk=h_chr) live in the feed, not here.
    '[role="banner"] [role="navigation"][aria-label="Facebook"] li:has(a[href*="/reel/"], a[href*="/reels/"], a[href*="/marketplace"], a[href*="/groups/"], a[href*="/gaming"], a[href*="/watch"])',
  ],
  appMenu: ['[aria-label="Account controls and settings"] > div:has([role="button"][aria-label="Facebook menu"])'],
  notifications: ['[aria-label="Account controls and settings"] > div:has([role="button"][aria-label="Notifications"])'],
  accountMenu: ['[aria-label="Account controls and settings"] > div:has([role="button"][aria-label="Account, your profile"])'],
  logo: ['[role="banner"] a[aria-label="Facebook"]'],
  composer: [
    // On Facebook's own Home the whole card is a labelled region, with a heading for screen readers.
    '[role="main"] [role="region"]:has([aria-label="Live video"]):has([aria-label="Photo/video"]):not(:has([data-focus="feed_story"]))',
    // The composer card has no label of its own: match the card by its buttons, and
    // never a container that also holds feed units, Stories or post headings.
    '[role="main"] div:has([aria-label="Live video"]):has([aria-label="Photo/video"]):not(:has([data-focus="feed_story"], [role="region"], h3, h4))',
  ],
  stories: [
    '[role="region"][aria-label="Stories"]',
    // The shelf between posts on Facebook's own Home. It has no heading, so the feed filter skips it.
    '[data-focus="feed_story"]:has([role="region"][aria-label="stories in feed"])',
  ],
  newMessageButton: ['[role="button"][aria-label="New message"]'],
  shareButton: ['[role="button"][aria-label^="Share "][aria-label*="post"]'],
  sponsored: ['[role="complementary"] section:has([aria-label$="sponsored content"])'],
};

/**
 * The feed has no [role="feed"]: each unit contains one of these. Do not add
 * `aria-posinset`: Facebook leaves it out for some accounts. A post opened over the
 * feed is not a unit, so dialogs are excluded.
 */
export const FEED_STORY = '[data-focus="feed_story"]:not([role="dialog"] *)';
export const MAIN = '[role="main"]';

/** A unit whose content is loaded (virtualized units are emptied far from view). */
export const FILLED_UNIT_MARK = 'h3, h4';
export const SHELF_TITLE = 'h3';
export const REEL_LINK = 'a[href*="/reel/"]';

/**
 * Facebook's tracking links carry a `__cft__` token. On ordinary posts every one
 * also carries `__tn__`; the subtitle link of an ad ("Sponsored" / "Ad") does not.
 */
export const TRACKING_LINK = 'a[href*="__cft__"]';
/**
 * Posts and ads have "Actions for this post by <author>"; shelves have the bare
 * "Actions for this post". The author heading is an h4 on the main feed but an h3
 * on the chronological feeds, so headings alone cannot tell a post from a shelf.
 */
export const POST_ACTIONS = '[role="button"][aria-label^="Actions for this post by "]';

export const MESSENGER_BUTTON = '[role="banner"] [role="button"][aria-label="Messenger"]';
export const HOME_TAB = '[role="banner"] [role="navigation"][aria-label="Facebook"] a[aria-label="Home"]';
export const ACCOUNT_BUTTON = '[role="button"][aria-label="Account, your profile"]';
export const ACCOUNT_DIALOG = '[role="dialog"][aria-label="Your profile"]';
export const MENU_ITEM = '[role="menuitem"]';

export const FEEDS_LINK = '[role="navigation"][aria-label="Feeds"] a[href*="filter="]';

/** Facebook chrome that the Calmuse menu replaces in the reading layout. */
export const LAYOUT_HIDE_SELECTORS: readonly string[] = [
  // The logo is not Calmuse's: hidden here even when its own switch is off.
  '[role="banner"] a[aria-label="Facebook"]',
  '[role="navigation"][aria-label="Feeds"]',
  '[role="navigation"][aria-label="Shortcuts"]',
  '[aria-label="Account controls and settings"] > div:has([role="button"][aria-label="Messenger"])',
];
/** The full-width tab bar, unless the user chose to show the tabs. */
export const TAB_BAR = '[role="banner"] > div:has([role="navigation"][aria-label="Facebook"])';

/** Engagement noise hidden in the reading layout (inside feed units only, never in post dialogs). */
export const READING_HIDE_SELECTORS: readonly string[] = [
  // The right column (contacts, birthdays): the layout is one page. In a photo or video
  // viewer the same role holds the caption and comments, which stay.
  '[role="complementary"]:not([role="dialog"] *)',
  // The author's picture: a masked SVG beside the heading, in a box with no text or media.
  `${FEED_STORY} div:has(> div :is(h3, h4)) > div:has(svg > mask):not(:has(h3, h4, img, video, [dir="auto"]))`,
  `${FEED_STORY} a[aria-label^="Hide post by "]`,
  `${FEED_STORY} [role="toolbar"][aria-label="See who reacted to this"]`,
  // The counts are drawn inside the Like, Comment and Share buttons themselves.
  `${FEED_STORY} [role="button"][aria-label^="React with "] span[dir="auto"]`,
  // The Like button after the reader has reacted ("Remove Love …").
  `${FEED_STORY} [role="button"][aria-label^="Remove "] span[dir="auto"]`,
  `${FEED_STORY} [role="button"][aria-label^="Comment on "] span[dir="auto"]`,
  `${FEED_STORY} [role="button"][aria-label^="Share "] span[dir="auto"]`,
  // Comments under a post: everything after the buttons, with previews, "View more comments",
  // the comment box, on live videos a divider and a pinned comment, and the notice that the
  // author limited who can comment. Hidden whole, so no link is left pointing at hidden
  // comments. Such a limited post has no Comment button, so Like marks the row too. The row
  // has no heading; anything larger that also holds the buttons is a post. Inside the row,
  // the parts beside Like hold a button or the reactions, which the notice never does.
  // Shelves (the bare "Actions for this post") are left out: their "Remove <name>" is not a Like.
  `${FEED_STORY}:not(:has([aria-label="Actions for this post"])) div:has([role="button"]:is([aria-label^="Comment on "], [aria-label^="React with "], [aria-label^="Remove "])):not(:has(h3, h4)) ~ div:is(:empty, :has([role="article"], form), :has([dir="auto"]):not([role="button"], :has([role="button"], [role="toolbar"])))`,
  `${FEED_STORY} [role="article"]`,
  `${FEED_STORY} form:has([contenteditable="true"])`,
];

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
    // The composer card has no label of its own: match the card by its buttons, and
    // never a container that also holds feed units, Stories or post headings.
    '[role="main"] div:has([aria-label="Live video"]):has([aria-label="Photo/video"]):not(:has([aria-posinset], [role="region"], h3, h4))',
  ],
  stories: ['[role="region"][aria-label="Stories"]'],
  newMessageButton: ['[role="button"][aria-label="New message"]'],
  shareButton: ['[role="button"][aria-label^="Share "][aria-label*="post"]'],
  sponsored: ['[role="complementary"] section:has([aria-label$="sponsored content"])'],
};

/** The feed has no [role="feed"]: each unit contains one of these. */
export const FEED_STORY = '[aria-posinset][data-focus="feed_story"]';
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

/** Facebook nests [role="main"] twice on the feed tabs; the inner one holds the column. */
export const INNER_MAIN = '[role="main"]:not(:has([role="main"]))';
/** The centered feed column: the reading layout draws its page here. */
export const FEED_COLUMN = `${INNER_MAIN} > div:has([aria-posinset])`;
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
  // The right column (contacts, birthdays): the layout is one page.
  '[role="complementary"]',
  // The author's picture: a masked SVG beside the heading, in a box with no text or media.
  `${FEED_STORY} div:has(> div :is(h3, h4)) > div:has(svg > mask):not(:has(h3, h4, img, video, [dir="auto"]))`,
  `${FEED_STORY} a[aria-label^="Hide post by "]`,
  `${FEED_STORY} [role="toolbar"][aria-label="See who reacted to this"]`,
  // The counts are drawn inside the Like, Comment and Share buttons themselves.
  `${FEED_STORY} [role="button"][aria-label^="React with "] span[dir="auto"]`,
  `${FEED_STORY} [role="button"][aria-label^="Comment on "] span[dir="auto"]`,
  `${FEED_STORY} [role="button"][aria-label^="Share "] span[dir="auto"]`,
  // Inline comment previews and the comment box (not seen in the 2026-12-21 sample).
  `${FEED_STORY} [role="article"]`,
  `${FEED_STORY} form:has([contenteditable="true"])`,
];

/**
 * Every Facebook selector Calmuse uses, in one place. Evidence and dates for each
 * one are in docs/selector-recon.md; re-check there when something leaks through.
 *
 * Rules: use roles, href patterns, Facebook's own data attributes, icon shapes and structure.
 * Never use an aria-label or text: Facebook writes them in the reader's language. Never use
 * its generated class names (such as `x1n2onr6`) either: they change with every deploy.
 */
import type { HideRule } from '../shared/settings.ts';

/**
 * Facebook names the parts of a post for its ads code. Posts and ads have an author's part;
 * shelves have none of these. The author heading is an h4 on the main feed but an h3 on the
 * chronological feeds, so headings alone cannot tell a post from a shelf.
 */
export const POST_AUTHOR = '[data-ad-rendering-role="profile_name"]';
const LIKE = '[data-ad-rendering-role="like_button"]';
const COMMENT = '[data-ad-rendering-role="comment_button"]';
const SHARE = '[data-ad-rendering-role="share_button"]';
/** The small button beside Like that opens the reactions. It marks Like even without its own name. */
const REACTION_PICKER = '[role="button"][aria-haspopup="dialog"]';

/** The top bar's menus open inside it as dialogs, and may hold navigation of their own. */
const NOT_IN_DIALOG = ':not([role="dialog"] *)';
/** The section tabs: the one navigation in the top bar that is a list. */
const TABS = `[role="banner"] [role="navigation"]:has(> ul)${NOT_IN_DIALOG}`;
/** The round buttons at the right, one per child: app menu, Messenger, notifications, account. */
const CONTROLS = `[role="banner"] [role="navigation"]:not(:has(> ul))${NOT_IN_DIALOG}`;
/** Only with all four there: with one missing, second place could be the notifications. */
const MESSENGER = `${CONTROLS} > div:nth-child(2):nth-last-child(3)`;
const LOGO = `[role="banner"] a:is([href="/"], [href$="facebook.com/"]):not([role="navigation"] *)${NOT_IN_DIALOG}`;
/** The left column of Facebook's own Home. */
const SHORTCUTS = '[role="navigation"]:has(a[href*="ref=bookmarks"])';
/** The left column of the chronological feeds. */
const FEEDS = '[role="navigation"]:has(a[href*="filter=friends"])';

/** The photo button of the post box: a file field between two buttons. Comment boxes have theirs in a form. */
const PHOTO_FIELD = '* + input[type="file"]:not(form *)';
const COMPOSER_BUTTONS = `${PHOTO_FIELD} + [role="button"], ${PHOTO_FIELD} + * > [role="button"]`;
/** The pencil icon of the round button at the bottom right. */
const NEW_MESSAGE_ICON = 'path[d^="M17.99.93a1.75"]';

/** Fixed page chrome hidden by CSS at document_start, keyed by the setting that controls it. */
export const STATIC_HIDE_SELECTORS: Readonly<Partial<Record<HideRule, readonly string[]>>> = {
  leftRail: [SHORTCUTS],
  navTabs: [
    // The tab list keeps Home; the feed tabs (filter=…&sk=h_chr) live in the feed, not here.
    `${TABS} li:has(a[href*="/reel/"], a[href*="/reels/"], a[href*="/marketplace"], a[href*="/groups/"], a[href*="/gaming"], a[href*="/watch"])`,
  ],
  appMenu: [`${CONTROLS} > div:first-child`],
  notifications: [`${CONTROLS} > div:nth-last-child(2)`],
  accountMenu: [`${CONTROLS} > div:last-child`],
  logo: [LOGO],
  composer: [
    // On Facebook's own Home the whole card is a labelled region, with a heading for screen readers.
    `[role="main"] [role="region"]:has(${COMPOSER_BUTTONS}):not(:has([data-focus="feed_story"]))`,
    // The composer card has no label of its own: match the card by its buttons, and
    // never a container that also holds feed units, Stories or post headings.
    `[role="main"] div:has(${COMPOSER_BUTTONS}):not(:has([data-focus="feed_story"], [role="region"], h3, h4))`,
  ],
  stories: [
    '[role="region"]:has([role="grid"] a[href*="/stories/"])',
    // The shelf between posts on Facebook's own Home. It has no heading, so the feed filter skips it.
    '[data-focus="feed_story"]:has([role="region"] a[href*="/stories/"])',
  ],
  newMessageButton: [`[role="button"]:has(> svg > ${NEW_MESSAGE_ICON}):not([role="banner"] *, [role="navigation"] *, [role="main"] *, [role="dialog"] *)`],
  shareButton: [`[role="button"]:has(${SHARE})`],
  sponsored: ['[role="complementary"] section:has([role="button"][aria-haspopup="menu"]):has(a[href*="l.facebook.com/l.php"])'],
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
/** Suggested people in a shelf. */
export const SUGGESTED_PERSON_LINK = 'a[href*="/friends/"][href*="profile_id="]';

export const MESSENGER_BUTTON = `${MESSENGER} [role="button"]`;
/** Set on the Home tab once its link has been changed; holds the old link. */
export const ORIGINAL_HREF = 'data-cm-home-href';
export const HOME_TAB = `${TABS} a:is([href="/"], [href$="facebook.com/"], [${ORIGINAL_HREF}])`;
export const ACCOUNT_BUTTON = `${CONTROLS} > div:last-child [role="button"][aria-haspopup="dialog"]`;
export const ACCOUNT_MENU_ITEM = '[role="dialog"] [role="menuitem"]';

export const FEEDS_LINK = `${FEEDS} a[href*="filter="]`;

/** Facebook chrome that the Calmuse menu replaces in the reading layout. */
export const LAYOUT_HIDE_SELECTORS: readonly string[] = [
  // The logo is not Calmuse's: hidden here even when its own switch is off.
  LOGO,
  FEEDS,
  SHORTCUTS,
  MESSENGER,
];
/** The full-width tab bar, unless the user chose to show the tabs. */
export const TAB_BAR = `[role="banner"] > div:has([role="navigation"]${NOT_IN_DIALOG} > ul)`;

/** The row's buttons. Like is also found by the picker beside it, in case its name goes once the reader has reacted. */
const POST_BUTTONS = `[role="button"] :is(${LIKE}, ${COMMENT}), [role="button"] + ${REACTION_PICKER}`;

/** Engagement noise hidden in the reading layout (inside feed units only, never in post dialogs). */
export const READING_HIDE_SELECTORS: readonly string[] = [
  // The right column (contacts, birthdays): the layout is one page. In a photo or video
  // viewer the same role holds the caption and comments, which stay.
  '[role="complementary"]:not([role="dialog"] *)',
  // The author's picture: a masked SVG beside the heading, in a box with no text or media.
  `${FEED_STORY} div:has(> div :is(h3, h4)) > div:has(svg > mask):not(:has(h3, h4, img, video, [dir="auto"]))`,
  // "Hide post", the cross after the post menu.
  `${FEED_STORY}:has(${POST_AUTHOR}) div:has(> div > [role="button"][aria-haspopup="menu"]) + div a[role="link"]:has(> svg)`,
  // Who reacted.
  `${FEED_STORY} [role="toolbar"]`,
  // The counts are drawn inside the Like, Comment and Share buttons themselves.
  `${FEED_STORY} [role="button"]:is(:has(${LIKE}), :has(${COMMENT}), :has(${SHARE}), :has(+ ${REACTION_PICKER})) span[dir="auto"]`,
  // Comments under a post: everything after the buttons, with previews, "View more comments",
  // the comment box, on live videos a divider and a pinned comment, and the notice that the
  // author limited who can comment. Hidden whole, so no link is left pointing at hidden
  // comments. Such a limited post has no Comment button, so Like marks the row too. The row
  // has no heading; anything larger that also holds the buttons is a post. Inside the row,
  // the parts beside Like hold a button or the reactions, which the notice never does.
  `${FEED_STORY}:has(${POST_AUTHOR}) div:has(${POST_BUTTONS}):not(:has(h3, h4)) ~ div:is(:empty, :has([role="article"], form), :has([dir="auto"]):not([role="button"], :has([role="button"], [role="toolbar"])))`,
  `${FEED_STORY} [role="article"]`,
  `${FEED_STORY} form:has([contenteditable="true"])`,
];

# Facebook DOM recon for Calmuse

Live inspection of a logged-in facebook.com session (English interface, desktop
Chromium, light mode) on **2026-12-21** (two sessions: recon, then a smoke test with the built extension). Each fact below was observed directly.
Facebook changes its markup often: re-check this file when something leaks
through, and update the "Checked" date.

No personal data is recorded here. Names, IDs and URLs from the session are left out.

## Hosts

| Fact | Value | Checked |
|---|---|---|
| Hostname | `www.facebook.com` redirects to **`web.facebook.com`** in some regions (adds `?_rdc=1&_rdr`) | 2026-12-21 |
| Consequence | Content script and host permission must match `https://*.facebook.com/*` | — |

## URLs

| Purpose | Path | Checked |
|---|---|---|
| Friends feed (chronological) | `/?filter=friends&sk=h_chr` | 2026-12-21 |
| Sibling feed tabs | `/?filter=all\|favorites\|groups\|pages&sk=h_chr` | 2026-12-21 |
| Full Messages page | `/messages/` (title "Messenger \| Facebook") | 2026-12-21 |
| Settings | `/settings` | 2026-12-21 |
| Avoid | `/feeds/` is a user's profile page, not a feed | 2026-12-21 |

Feed comparison (scrolled samples, 2026-12-21):

| Feed | Group posts | Reels / PYMK boxes | In-feed ads |
|---|---|---|---|
| Main (`/`) | yes | yes | about every 7th post in one session (15 ads); none in two later runs of 70–80 posts |
| `filter=friends` | **none** | none | **yes**: one ad at position 1 on about half the page loads |
| `filter=all` | most posts | none | none seen on 2026-12-21; **about every third unit** on 2026-12-22 (9 of 9 checked had an ad button such as "Send message") |

The chronological feeds are therefore not ad-free: the sponsored detector must run on them too.

## Top bar (`[role="banner"]`)

The labels below are how the English page names things. **Do not select on them**: see
[Language-free signs](#language-free-signs-checked-2026-12-25).

| Element | Selector |
|---|---|
| Logo | `[role="banner"] a[aria-label="Facebook"]` |
| Search input | `input[role="combobox"][aria-label="Search Facebook"]` |
| Nav tab list | `[role="navigation"][aria-label="Facebook"]`; each tab is an `li` around its `a`, so hiding uses `li:has(a[href…])` |
| Home tab | `a[aria-label="Home"][href="/"]` |
| Reels tab | `a[aria-label="Reels"]` (href `/reel/?s=tab`) |
| Marketplace tab | `a[aria-label="Marketplace"]` (href `/marketplace/…`) |
| Groups tab | `a[aria-label="Groups"]` (href `/groups/`) |
| Gaming tab | `a[aria-label="Gaming"]` (href `/gaming/play/…`) |
| Right-side controls | `[role="navigation"][aria-label="Account controls and settings"]`; each control is a direct child `div` holding one labelled button |
| App menu | `[role="button"][aria-label="Facebook menu"]` |
| Messenger | `[role="button"][aria-label="Messenger"]` (two nested matches) |
| Notifications | `[role="button"][aria-label="Notifications"]` (two nested matches) |
| Account / avatar | `[role="button"][aria-label="Account, your profile"]` |

## Language-free signs (checked 2026-12-25)

Every `aria-label` is written in the reader's language ("Shortcuts" is "Lối tắt" in Vietnamese), so
Calmuse selects on the signs below. In English each one matched the same elements as the label it
replaced, on Home, the All and Friends feeds, Groups, Marketplace and Settings, over about 80 posts
by different authors. The signs that replaced the post box, New message, logo, tab and Messenger
labels were compared the same way, in Vietnamese.

| Element | Sign |
|---|---|
| Post or ad, not a shelf | `[data-ad-rendering-role="profile_name"]` around the author's heading |
| Like, Comment, Share | `[data-ad-rendering-role="like_button"]`, `comment_button`, `share_button`: an empty `div` after the icon, inside the button |
| Reaction picker | `[role="button"][aria-haspopup="dialog"]` right after Like |
| Post menu, then "Hide post" | `[role="button"][aria-haspopup="menu"]`; the cross is a link in the next box |
| Section tabs | the top bar's navigation with a `ul` directly inside |
| Round buttons | the top bar's other navigation, one child `div` each: app menu, Messenger, notifications, account |
| Left column | Home: links with `ref=bookmarks`; chronological feeds: links with `filter=friends` |
| Post box | an `input[type="file"]` between two buttons, outside any `form`. On a profile the cover photo has a file field too, but as the first child |
| Stories | a region with `a[href*="/stories/"]`; the top one also holds a `role="grid"` |
| People you may know | three or more `a[href*="/friends/"][href*="profile_id="]` in a shelf |
| New message | the pencil icon, a `path` starting `M17.99.93a1.75` |
| Right-column ads | a `section` with a menu button and an `l.facebook.com/l.php` link |

- English is not one language either: the round buttons' container is "Account controls and settings"
  in English (UK) and "Account **C**ontrols and **S**ettings" in English (US). Version 1.2.0 knew only
  the first, so those four buttons stayed visible for readers with English (US).
- A label can also change with the page's state: with one unread notification the button is
  "Notifications, 1 unread". In 1.2.0 that brought the button and its red badge back.
- "Log out" has no such sign, so it is found by its text ("Đăng xuất" in Vietnamese).
- Every page also holds two hidden-field forms that post to `/logout.php`. Calmuse does not use them;
  submitting one was not tried.
- Facebook wraps the content of posts far from the viewport in `<div hidden>`, which looks like a
  post with nothing in it.
- `?locale=vi_VN` in the address does nothing for a logged-in account; the language is an account setting.
- The fixtures `ad-in-feed`, `ad-in-feed-carousel`, `ad-in-feed-message`, `post-friend` and `post-group` were
  captured by a sanitizer that dropped `data-ad-rendering-role`. The author and button values were put
  back on 2026-12-25, in the same places as on the live page.

## Page regions

| Element | Selector |
|---|---|
| Left rail | `[role="navigation"][aria-label="Shortcuts"]` |
| Right rail | `[role="complementary"]` (no label) |
| Right-rail ads | a `section` inside `[role="complementary"]` holding `[aria-label$="sponsored content"]` ("Open menu for X sponsored content"); heading `h3` text is `Sponsored` + U+200B zero-width space; links go through `l.facebook.com/l.php` |
| Composer | `[role="button"]` whose text starts "What's on your mind"; siblings `[aria-label="Live video"]`, `[aria-label="Photo/video"]`, `[aria-label="Feeling/activity"]`. The card is the smallest `div` holding both labelled buttons and no feed unit, Stories or heading |
| Layout row | navigation, `h1`, `[role="main"]`, `[role="complementary"]` |
| Stories | `[role="region"][aria-label="Stories"]` (contains `[role="grid"][aria-label="stories tray"]`) |
| New message button | `[role="button"][aria-label="New message"]` |

## Reading layout (checked 2026-12-22, All feed and `/`, desktop Chromium)

- `[role="banner"]` has no box of its own. Its direct children are separate fixed panels: logo
  and search (left, 360 px), the tab bar (full width) and the account controls (right). The
  search dropdown opens inside the left panel. In a narrow window search shrinks to an icon.
- The feed tabs are a left column, `[role="navigation"][aria-label="Feeds"]`, on the
  chronological feeds. Facebook's own Home has `Shortcuts` there instead.
- `[role="main"]` is nested twice on the chronological feeds and appears once on `/`. The inner
  one centers its only child, the feed column. A wrapper two or three levels below that child
  is fixed at 680 px.
- The page has a minimum width of 900 px, so narrower windows scroll sideways without Calmuse too.
- Opening a post or photo changes the URL while the feed stays in the DOM behind it, inside an
  `aria-hidden="true"` ancestor. Going to Groups removes the feed.
- Group posts carry `data-ad-rendering-role="story_message"` as well (the older `post-group`
  fixture does not).
- The photo and reel viewers are a `role="dialog"` that holds its own `main` and a `complementary` panel
  (caption and comments). They fill the window exactly; the page behind them has no height of its own.
- Opening a reel pushes one history entry, and every next reel **replaces** it, so one step back is the feed.
  `/reel/?s=tab` and `/watch/` turn themselves into `/reel/<id>` after loading.
- Post text is 15 px on spans nested inside `[dir="auto"]` in some posts and inherited in others. Posts on a
  colored background have no `[dir="auto"]` and set their size inline.
- Facebook shortens the page above the viewport when it returns to the feed, so compare a post's place on
  screen, not `scrollY`.
- Facebook's own Home differs from the chronological feeds. The post box is a `role="region"` labelled
  "Create a post" that contains an `h3`, and a Stories shelf sits between posts: a feed unit with no heading,
  holding `[role="region"][aria-label="stories in feed"]`.
- Comments under a post (seen on Facebook's own Home) are the block right after the row of buttons. It holds the
  `role="article"` previews, "View more comments" (a button with no label) and the comment box.
- On live videos the block after the buttons is split into siblings: an empty 1 px divider, the comment box, then
  the comments with "Pinned comment".
- When the author limits who can comment (found 2026-12-23), the post has no Comment button. After the buttons come a
  notice with an icon and "<author> limited who can comment on this post." (no label, button or `role="article"`),
  then the usual comments block.
- Messenger (`/messages/`) uses its own color variables: `--messenger-card-background`, `--mwp-header-background-color`,
  `--mwp-message-row-background` and `--chat-incoming-` / `--chat-outgoing-message-bubble-background-color`. Its search box
  is collapsed to an icon. It can cover the page with a PIN prompt; never answer it during QA.
- After the reader reacts, the Like button's label changes from "React with Like" to "Remove Love …".
- In group posts the author's name is a `span` inside the link with its own font size, in a flex row with the time.
- `--font-family-default` on the root holds the font Facebook uses on this system.
- The author's picture is an `svg` with a `mask`, in a box beside the heading.
- Like, Comment and Share are icons only; their text is just the count.
- On some posts (seen 2026-12-23 on one with no reactions or comments) Facebook spreads these buttons over the
  whole row. The report does not record styles, so which flex rule does it is not known.
- Facebook's policy allows fonts from `data:`, its own hosts and `fonts.gstatic.com`. Extension
  files listed in `web_accessible_resources` load in spite of it.

## Feed

- **There is no `[role="feed"]` any more.** Each feed unit contains
  `div[data-focus="feed_story"]`. The unit is the child of the list
  container (the lowest common ancestor of all these nodes).
- **`aria-posinset` is not always there (found 2026-12-23).** Every unit had it in the
  2026-12-21 and 2026-12-22 sessions. The page source of a session in Chrome 158 on macOS
  (British English) has none, and screenshots of its loaded All feed and Home show every rule that
  needed it failing: ads, shelves, pictures, counts and page width. Nothing in the source ties it to
  macOS, so treat it as a Facebook variant that can reach any account. Never select on it.
- The feed is virtualized: units far from the viewport stay in the DOM but are
  emptied (height under 50 px, no `h3`/`h4`), and units far above are removed for
  good. Detectors must run again when a unit is filled.
- **Post or shelf:** posts and ads have an actions button labelled
  `Actions for this post by <author>`; shelves have the bare `Actions for this post`.
  Headings do not tell them apart: authors are `h4` on the main feed but **`h3` on the
  chronological feeds**, the same level as shelf titles.
- Reels shelf: `h3` text `Reels`, plus several `a[href*="/reel/"]`.
- People you may know: `h3` text `People you may know`.
- Post text: `[data-ad-rendering-role="story_message"]`.
- Post buttons (labels include the author's name):
  - Share: `[aria-label^="Share "][aria-label*="post"]`
  - Like: `[aria-label^="React with Like"]`; reactions summary: `[role="toolbar"][aria-label="See who reacted to this"]`
  - Comment: `[aria-label^="Comment on "]`
  - Counts sit inside these buttons as `span[dir="auto"]`.
  - Actions menu: `[aria-label^="Actions for this post"]`; hide: `[aria-label^="Hide post by"]`
- Comment previews are nested `[role="article"]`; the inline comment box is a `form` with a `[contenteditable="true"]`.
- Group posts link to `/groups/<id>/user/<id>/` in their header.
- On a reel post, "Comment" opens the `/reel/<id>` viewer, not a post dialog.

## Sponsored (in-feed)

- **The label cannot be read as text.** It is drawn in one of two ways:
  - an `svg` with a nested `<use href="#SvgWml…">` (glyph shapes, no text);
  - shuffled letters with U+034F joiners and decoy characters (seen as "Ad" on the
    Friends feed, 2026-12-21).
- Many `[aria-hidden][data-0]…[data-19]` decoy nodes are scattered through each
  unit (22–44 per post).
- **Structural signal (confirmed 2026-12-21 on 17 ads and over 200 posts across both feeds):**
  Facebook's tracking links carry `__cft__`. On ordinary posts every one also carries
  `__tn__` (`,O,P-R` and others). The ad's subtitle link has `__cft__` and **no**
  `__tn__`, whichever way the label is drawn. Only units with a post actions button
  are judged, so shelves never count as ads.
- Fixtures: `ad-in-feed`, `ad-in-feed-carousel`, `ad-in-feed-message` (SVG label, main
  feed) and `ad-in-feed-text-label` (shuffled-text label, Friends feed).
- `ad-in-feed-no-position` is from the 2026-12-23 page source, before Facebook's scripts ran. The
  tracking-link signal holds there too.

## Theme

- Facebook sets colors as CSS variables on `:root` (about 2,900 declarations) and
  again on about 32 nested `.__fb-light-mode` elements; dark mode uses `.__fb-dark-mode`.
  Overrides must target all three.
- Core variables, light → dark values:

| Variable | Light | Dark |
|---|---|---|
| `--surface-background`, `--card-background` | `#FFF` | `#242526` |
| `--web-wash` | `#F2F4F7` | `#18191A` |
| `--primary-text` | `#080809` | `#E4E6EB` |
| `--secondary-text` | `#65686C` | `#B0B3B8` |
| `--divider` | `#D0D3D7` | `#3E4042` |
| `--nav-bar-background` | `#FFF` | `#242526` |
| `--comment-background` | `#F0F2F5` | `#3A3B3C` |
| `--accent` | `#0866FF` | `hsl(214, 100%, 59%)` |
| `--primary-button-background` | `#0866FF` | `#2374E1` |
| `--blue-link` | `#0064D1` | `#4599FF` |
| `--popover-background` | `#FFF` | `#3E4042` |
| `--input-background` | `#FFF` | `#242526` |
| `--hover-overlay` | — | `rgba(255,255,255,.1)` |
| `--primary-icon` / `--secondary-icon` | — | `#E4E6EB` / `#B0B3B8` |
| `--placeholder-text` | — | `#8A8D91` |

- Other variables that paint visible surfaces (found while checking the themes live):
  `--text-input-bar-background` (search box), `--secondary-button-background`
  (round top-bar buttons, feed tab icons), `--hosted-view-selected-state` (selected
  feed tab), `--overlay-alpha-80` (the backdrop behind a post dialog, light value
  `rgba(244,244,244,.8)`).
- Calmuse's own dark theme was checked live. Facebook's own dark-mode switch was not
  flipped during recon (it is an account setting).

## Account menu (logout)

- Opening `[aria-label="Account, your profile"]` shows `[role="dialog"][aria-label="Your profile"]`
  with `[role="menuitem"]` items whose text is "Settings & privacy" and "Log out".
  There is no plain URL for these. (Opened and closed with Escape during recon; "Log out" was not clicked.)

## Navigation

- Facebook is a single-page app. Chromium exposes the Navigation API
  (`navigation.addEventListener('currententrychange')`); Calmuse polls the URL every
  500 ms where it is missing.
- The top-bar Messenger button opens a chat popup in place; `/messages/` is the full page.

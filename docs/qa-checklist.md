# Calmuse QA checklist

Run this on a real logged-in account (desktop Chrome) before each
release, in light and dark, with the reading page on and off. Load the release build:
`npm run build && npm run zip`, unzip it, then load the folder unpacked.

The automated suites cover the same ground on sanitized fixtures:
`npm test` (unit, jsdom) and `npx playwright test` (the built extension in Chromium).
This list covers what only a live page can show.

Rules for live QA: read only. Do not post, react, comment, follow or change account
settings. Screenshots of a real feed show real people: never commit them.

Debug mode (popup footer) outlines hidden units instead of removing them and logs
each decision to the console with the prefix `[calmuse]`.

## Checklist

| # | Check | How |
|---|---|---|
| 1 | Home opens the All feed, nothing flashes | Hard-refresh `facebook.com/`. URL becomes `/?filter=all&sk=h_chr`; Stories, left rail, composer never appear, even for a frame |
| 2 | "Open Home on" works | Pick each choice in the popup, then open Home. "Last feed I used" follows the menu |
| 3 | Top bar | Reading page: only search is left, no Facebook logo. Other pages: search, Home and Messenger |
| 4 | Feed has no ads, Reels boxes or "People you may know" | Set Home to Facebook's own, scroll the main feed past 50 posts with debug on. Every ad and shelf is outlined; no ordinary post is |
| 5 | Ads on the All and Friends feeds are hidden | Scroll 20 posts, including position 1 (ads often appear there) |
| 6 | Right-column ads are hidden | Main feed: the "Sponsored" block on the right is gone |
| 7 | Share buttons are hidden | On any post |
| 8 | Messenger opens the full page | Use the menu, and the Messenger button on another page: `/messages/` opens, no chat popup |
| 9 | Blocked pages | Open `/reel/`, `/reels/`, `/marketplace`, `/gaming`, `/watch`: the Calmuse screen shows, video is paused, focus is on "Back to feed", keys do not reach the page |
| 10 | Interstitial buttons | "Back to feed" returns to the same post when the feed is still loaded, and opens the feed otherwise; "Continue anyway" shows the page until you leave it |
| 21 | One video | Open a reel from the feed: it plays. Scroll to the next: Calmuse asks. "Watch this one" allows only that one |
| 22 | Photo viewer | Caption and comments show on the right, and the page does not scroll below the photo |
| 11 | Popup switches apply without a reload | Flip each switch and each Hide rule with a Facebook tab open |
| 12 | Settings persist | Close and reopen Chrome; the popup shows the same values |
| 13 | Facebook settings link | Opens `/settings` in the Facebook tab |
| 14 | Log out | Logs out of Facebook (do this last, or with a test account) |
| 15 | Themes and colours | Light, dark and auto (follow the system setting), each in brown, grey and blue, look right on the feed, the top bar, the search box, a post dialog and its backdrop, comments |
| 16 | Reading page | One centered page, 48% of the window (at least 560 px), starting at the top; book font; no cards, pictures, counts or right column |
| 17 | Performance | With debug on, no "slow scan" warnings while scrolling |
| 18 | Aa panel | Font, own font, size, spacing, width, theme and colour apply at once and survive a reload |
| 19 | Menu, refresh and keys | Each menu item opens its page; refresh loads new posts from the top; J and K jump between posts, and do nothing while typing |
| 20 | Open and close a post and a photo | The text keeps the reading font, the Calmuse controls step aside, and closing returns to the same place |
| 23 | Problem report | Report an ad or any post: one click picks the whole post and does not open it. Read the report: no names, text or IDs. Copy and Save file both work |
| 24 | Post header | Names are smaller and muted, on one line with the time; a long name wraps with no dot before the time. The text sits close below, and the space above and below the line between posts looks the same. Check a friend post, a group post, a shared post and one with a verified badge |
| 25 | Search on the reading page | Click the search box, then type: the menu and refresh are gone while results show, and come back after it closes |
| 26 | Another language | Switch the account to a language other than English and repeat 1, 3, 4, 7, 14 and 16. Nothing of Facebook's own shows through the reading page |

## Results

### 2026-12-25, build 1.3.0 (Chromium via agent-browser, Vietnamese and English (US))

Checked the language-free rules and the new colours, read only. The version number was raised after these checks.

| Check | Result |
|---|---|
| Reading page, Vietnamese, light and dark | Pass: no Facebook chrome, ads, shelves, pictures or counts |
| Facebook's own Home, Vietnamese | Pass: post box, Stories at the top and between posts, Reels, "People you may know" and right-column ads hidden |
| Old rules against new ones, English (US), Home and All, 69 authors | Same elements, except the four round buttons, which only the new rules find |
| Search, menu, opened post, groups page, own profile | Pass in both languages |
| Grey and blue, English (US) | Pass: the feed in light and dark; an opened post and a groups page in grey, dark |
| One unread notification, English (US) | Pass: the button and its badge stay hidden |
| Log out | The right item is found in both languages; not clicked |
| Messenger button | Matched, not clicked: opening Messenger can mark chats as read |
| Post the reader has reacted to | None came up; e2e covers it |

### 2026-12-22, build 1.1.3 (Chromium via agent-browser, English)

| Check | Result |
|---|---|
| Messenger page in light and dark, and its PIN prompt in dark | Pass, no grey, white or blue surfaces left. No conversation was opened, so chat bubbles are not checked live |
| Live post with a pinned comment | Pass, hidden each of the 8 times it was checked |
| Search icon in the top bar without the logo | Pass, no gap |

### 2026-12-22, build 1.1.2 (Chromium via agent-browser, English, dark)

Checked on Facebook's own Home as well as the chronological feeds, read only.

| Check | Result |
|---|---|
| Post box and Stories, top and between posts, on Facebook's own Home | Pass, hidden |
| Group post author and time | Pass, same baseline, author at 17 px (the 1.1.1 result measured the link, not its text, which was still 13 px) |
| Count on a post the reader reacted to | Pass, hidden; the reaction icon stays |
| Comments under a post | Pass, hidden. A post with "View more comments" did not come up again after the fix; e2e covers it |
| Share icon, when switched on | Same opacity as Like and Comment; compared by style only |
| Facebook's own font | Pass on Linux; not checked on Windows |

### 2026-12-22, build 1.1.1 (Chromium via agent-browser, English)

| # | Result | Notes |
|---|---|---|
| 10 | Pass | The post came back at the same place on screen (111 px from the top before and after) |
| 21 | Pass | Opened, scrolled with the wheel, asked at the next reel. "Watch this one" in e2e and unit tests only |
| 22 | Pass, cause of the gap not found | Panel back at 360 px. Empty space below a photo was reported by a user but not reproduced in 12 tries; the page behind a viewer is now locked |

Also measured live: post text, "See more" and headings at 20 px, group post authors at 17 px, and the video
tooltip in both themes.

### 2026-12-22, build 1.1.0 (Chromium via agent-browser, English, light system theme)

Checked the new reading page on the live site, read only.

| # | Result | Notes |
|---|---|---|
| 1 | Partly | `/` opened All with the page in place. First paint is checked in e2e only |
| 2 | Not run live | e2e covers All, Friends and Facebook's own Home; unit tests cover the rest |
| 3 | Pass | Search only, no logo, on the reading page |
| 5 | Pass | About every third unit on All was an ad. The 9 hidden units that could be inspected all had an ad button |
| 15 | Partly | Feed and post dialog in dark, feed in light. Auto is checked in e2e only |
| 16 | Pass | Checked at 900, 1366, 1440 and 1600 px |
| 17 | Partly | Debug mode was not on. Most frames took under 35 ms while scrolling 14 screens; five took 74 to 113 ms |
| 18 | Pass | Font, size and theme live, with a reload. Own font, spacing and width in unit tests only |
| 19 | Pass | Groups, Friends, refresh, J and K. Pages, Favourites, Saved and Messenger not clicked live |
| 20 | Pass, after a fix | The controls used to stay visible over an opened photo |

Not repeated live for this build: 4, 6 to 14. Log out (14) has never been clicked live.

### 2026-12-21, build 0.1.0 (Chromium via agent-browser, English, light system theme)

| # | Result | Notes |
|---|---|---|
| 1 | Pass | Redirect after stored settings load; no flash in the e2e first-paint probe |
| 2 | Pass | e2e and unit tests; "Back to feed" returned to the chosen tab live |
| 3 | Pass | |
| 4 | Pass | Two runs of the main feed (82 and 71 posts): Reels and PYMK shelves hidden, no ordinary post hidden. No ads appeared in those runs; the detector was checked on 15 main-feed ads earlier the same day |
| 5 | Pass, after a fix | An "Ad" with a shuffled-text label leaked through; the detector now uses the tracking-link signal and caught it on later loads |
| 6 | Pass | |
| 7 | Pass | |
| 8 | Pass | |
| 9 | Pass, after a fix | Focus used to move to the reel behind the screen; focus and keys are now held by the dialog |
| 10 | Pass | Also from a reel post's Comment button |
| 11 | Pass | e2e. Live runs changed settings through storage, not the popup |
| 12 | Pass | e2e (persistent profile) |
| 13 | Not run live | Unit test only |
| 14 | Not run live | Would log out the recon account; unit-tested against the live account-menu fixture |
| 15 | Pass, after a fix | Search box, round buttons, selected feed tab and the dialog backdrop kept Facebook's light colors in dark mode; now mapped. Auto checked in e2e only. Facebook's own dark-mode switch not tried |
| 16 | Pass | 640 px column, centered |
| 17 | Pass | No slow-scan warning during the runs; a marker query costs about 0.04 ms |

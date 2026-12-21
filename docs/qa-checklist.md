# Calmuse QA checklist

Run this on a real logged-in account (English interface, desktop Chrome) before each
release, in light and dark, with reading mode on and off. Load the release build:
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
| 1 | Home opens the Friends feed, nothing flashes | Hard-refresh `facebook.com/`. URL becomes `/?filter=friends&sk=h_chr`; Stories, left rail, composer never appear, even for a frame |
| 2 | Last feed tab is remembered | Pick "All", open Home again: it opens "All" |
| 3 | Top bar is reduced to search, Home and Messenger | Logo, Reels/Marketplace/Groups/Gaming tabs, app menu, bell and avatar are gone |
| 4 | Feed has no ads, Reels boxes or "People you may know" | Turn the Friends-feed switch off, scroll the main feed past 50 posts with debug on. Every ad and shelf is outlined; no ordinary post is |
| 5 | Ads on the Friends feed are hidden | With the switch back on, check position 1 (ads often appear there) |
| 6 | Right-column ads are hidden | Main feed: the "Sponsored" block on the right is gone |
| 7 | Share buttons are hidden | On any post |
| 8 | Messenger opens the full page | Click the Messenger button: `/messages/` opens, no chat popup |
| 9 | Blocked pages | Open `/reel/`, `/reels/`, `/marketplace`, `/gaming`, `/watch`: the Calmuse screen shows, video is paused, focus is on "Back to feed", keys do not reach the page |
| 10 | Interstitial buttons | "Back to feed" opens the feed; "Continue anyway" shows the page until you leave it |
| 11 | Popup switches apply without a reload | Flip each switch and each Hide rule with a Facebook tab open |
| 12 | Settings persist | Close and reopen Chrome; the popup shows the same values |
| 13 | Facebook settings link | Opens `/settings` in the Facebook tab |
| 14 | Log out | Logs out of Facebook (do this last, or with a test account) |
| 15 | Themes | Light, dark and auto (follow the system setting) look right on the feed, the top bar, the search box, a post dialog and its backdrop, comments |
| 16 | Reading mode | One centered column about 640 px wide, larger post text, no counts, no comment previews, no right column |
| 17 | Performance | With debug on, no "slow scan" warnings while scrolling |

## Results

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

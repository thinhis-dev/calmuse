# Brainstorm: Calmuse — distraction-free Facebook (Chrome extension)

Date: 2026-12-21. Status: contract accepted through interview. Not implemented yet.

## Outcome

A Chrome Web Store extension named **Calmuse**. It turns facebook.com into a calm,
reading-first feed of friends' posts, without navigation clutter, suggestions,
ads, Reels or posting prompts. It adds its own light/dark theme and an optional
reading mode.

## Decisions (from the user interview)

| Topic | Decision |
|---|---|
| Name | Calmuse |
| Audience | Public, Chrome Web Store |
| Interface language in v1 | English only (text matchers live in one locale table so more languages can be added later) |
| Stack | TypeScript + Vite, Manifest V3 |
| Feed source | Send Home to Facebook's built-in Friends feed, with Calmuse's hide filters as a backup layer |
| Composer ("What's on your mind") | Hidden |
| Stories | Hidden |
| Top-right avatar / account menu | Hidden completely |
| Groups | Hide navigation only; group posts stay in the feed |
| Direct URLs to Reels, Marketplace, Gaming, Watch | Show a calm "blocked" screen with a "continue anyway" button |
| Reading mode | A toggle: narrow centered column, larger type, engagement noise hidden (reaction counts, comment previews, "shared this" lines) |
| Settings | Popup with switches: theme (light / dark / auto), reading mode, and each hide rule |
| Messenger button | Opens the full Messages page (`facebook.com/messages/`), not the chat popup |

## What gets hidden

- Left sidebar, including shortcuts and games.
- Top navigation: Video/Reels, Marketplace, Groups and Gaming tabs; the app-grid menu; the notifications bell; the account avatar.
- The Facebook logo; the search bar is restyled to look simple.
- The composer, the Stories row, the floating "new message" button.
- In the feed: Reels boxes, "People you may know" boxes, and Sponsored posts.
- On each post: the Share button.

## Constraints

- Facebook's class names are generated and change often. Selectors must use more
  stable hooks: `role`, `aria-label`, link patterns (`/reel/`, `/marketplace/`,
  `/groups/`, `/gaming/`, `/watch/`), `data-pagelet`, and heading text.
- The feed loads as you scroll, so filtering needs a MutationObserver. The
  hide-CSS must load at `document_start` so nothing flashes on screen.
- Theme works by overriding Facebook's own CSS variables (`--surface-background`,
  `--primary-text`, and so on), not its generated classes.
- Web Store requirements: a privacy policy (no data collected, settings kept in
  `chrome.storage.sync`), the narrowest permissions (host access to
  `*.facebook.com` and `storage` only), and no remote code.
- Facebook is a single-page app, so route changes must be detected (pushState/popstate)
  to apply the blocked-URL screen and the Friends-feed redirect.

## Non-goals (v1)

- Interface languages other than English.
- Firefox, Safari and mobile apps; messenger.com.
- Changes to the Messenger page itself; profile, group and event pages beyond the shared top bar.
- Any server, account, analytics or tracking.

## Acceptance criteria

1. With Calmuse on, the Home page shows the Friends feed with none of the hidden items listed above, and nothing flashes during the first paint.
2. Scrolling 50+ posts shows no Sponsored post, no Reels box and no "People you may know" box. Any miss is logged in a debug mode.
3. Clicking the Messenger icon opens `facebook.com/messages/`, with no chat popup.
4. Opening `/reel/…`, `/marketplace`, `/gaming` or `/watch` shows the blocked screen, and "continue anyway" works.
5. Each popup switch takes effect without a page reload and is kept across sessions.
6. Light, dark and auto themes look right across the feed, post dialogs and the top bar.
7. With reading mode on, the feed is one centered narrow column with larger type and no reaction counts or comment previews.
8. The build outputs a zip ready for the Web Store. The permissions are `storage` plus host access to facebook.com only.

## Trade-offs

- **Friends feed + filters (chosen).** Relies most on Facebook keeping a Friends-only
  feed reachable by URL. Fails first if Meta removes that feed or changes its URL;
  the filters then become the only defense.
- **Main feed + filters only (rejected).** Relies on the filters keeping up with the
  scrambled Sponsored label. Fails first the next time Facebook changes it, so ads
  leak through until a fix ships.
- **Text-based detection (chosen) vs layout-based detection.** Text matching is
  simple but tied to the interface language, so v1 is English only. Fails first on
  non-English interfaces or when Facebook splits labels into scattered characters.

## Better approaches

- Facebook's Friends feed replaces most of the ad and suggestion filtering, so the extension doesn't depend on its weakest detector.
- Overriding Facebook's CSS variables instead of its class names makes the themes survive Facebook's frequent markup changes.
- The Messenger button targets `facebook.com/messages/` instead of `/messenger`, because standalone Messenger web is being folded into Facebook.

## Risks

- Hiding Sponsored posts needs ongoing maintenance; plan fast updates through the Web Store.
- Web Store review: extensions that change Facebook are allowed. The listing must not use Meta's trademarks in the name or icon.
- If the account menu is hidden, users need another way to reach Settings and Log out. Recommendation: add an "Account" link in the popup.

## Unresolved questions

- The exact Friends feed URL on the current Facebook build (to confirm on a live session).

## Resolved after interview

- The popup includes Settings and Log out links to make up for the hidden avatar menu (user confirmed 2026-12-21).
- Live recon showed that the Friends feed has no group posts. Decision: Home opens Friends by default, Facebook's feed tabs stay visible, and Calmuse remembers the last tab (user confirmed 2026-12-21).

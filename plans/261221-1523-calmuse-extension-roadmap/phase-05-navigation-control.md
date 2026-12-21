---
phase: 5
title: "Phase 5: Navigation control"
status: done
priority: P1
effort: "1d"
dependencies: [2, 3]
---

# Phase 5: Navigation control

## Overview

Control where Facebook takes you: Home opens the Friends feed, blocked sections
show a calm interstitial, and the Messenger button opens the full Messages page
instead of the popup.

Confirmed in recon: the Friends feed is `/?filter=friends&sk=h_chr`, Messages is
`/messages/`, and the Messenger control is `[role="button"][aria-label="Messenger"]`.
Facebook appends `_rdc=1&_rdr` when redirecting `www` to `web`, so path checks
must ignore those query keys.

## Design

- `router.ts`: detects single-page navigation. Wrap `history.pushState` and
  `replaceState` in the page's main world, or poll `location.href` cheaply. Also
  listen for `popstate`. Emits `onRouteChange(url)`.
  - Content scripts live in an isolated world and cannot see the page's
    `history` calls. Use the Navigation API (`navigation.addEventListener('navigate')`),
    which Chrome supports, and fall back to a 500 ms URL check. Confirm which one
    works in phase 2 or at the start of this phase.
- **Friends feed redirect** (`friendsFeed` setting): when the path is `/` or
  `/home.php` and the query has no `sk=h_chr` (any `filter=` tab the user picked is respected),
  `location.replace('/?filter=' + settings.feedFilter + '&sk=h_chr')`.
  When the user opens any `?filter=X&sk=h_chr` tab, save `X` as `feedFilter`, so
  Home returns to the last tab they chose (default `friends`). Facebook's feed tabs
  (All / Favourites / Friends / Groups / Pages) are **never hidden**: they are how
  the user reaches group posts. Also rewrite the Home tab's `href`, so
  clicking it goes straight to the Friends feed. Loop guard: redirect at most once
  per page load. If the Friends feed fails to load (no `[aria-posinset][data-focus="feed_story"]` after 5
  seconds, or the URL is changed back), stop redirecting for this session and log it.
- **Blocked-page interstitial** (`blockPages` setting): when the path matches
  `/reel/`, `/reels/`, `/marketplace`, `/gaming`, `/watch`, cover the page with a
  calm full-screen panel ("This section is hidden by Calmuse"), with
  "Back to feed" and "Continue anyway" buttons. Continue anyway allows that path
  until the next route change. The page underneath is not removed, only covered,
  and video under the overlay is paused.
- **Messenger** (`messengerFullPage` setting): a click listener in the capture
  phase on `document` that matches the Messenger button selector, then
  `preventDefault()` plus `stopImmediatePropagation()` and navigates to
  `MESSAGES_URL`. Works with the keyboard too (Enter/Space reach the same click).

## Files to create / modify

- Create: `/home/bim-dev/projects/calmuse/src/content/router.ts`
- Create: `/home/bim-dev/projects/calmuse/src/content/friends-feed.ts`
- Create: `/home/bim-dev/projects/calmuse/src/content/interstitial.ts` and `styles/interstitial.css`
- Create: `/home/bim-dev/projects/calmuse/src/content/messenger.ts`
- Modify: `/home/bim-dev/projects/calmuse/src/content/early.ts`
- Create: `/home/bim-dev/projects/calmuse/tests/router.test.ts`, `friends-feed.test.ts`, `interstitial.test.ts`: path matching, loop guard, and the continue-anyway state.

## Todo

- [x] Route-change detection (Navigation API, with polling as a fallback)
- [x] Friends feed redirect with a loop guard and automatic shut-off
- [x] Remember the last feed tab (`feedFilter`)
- [x] Interstitial with Back and Continue anyway, video paused
- [x] Messenger click intercept
- [x] Unit tests for path matching and guards
- [x] Live check of each flow

## Success criteria

- Opening facebook.com lands on the Friends feed with no visible bounce and no redirect loop.
- Opening a `/reel/<id>` link from a chat shows the interstitial. Continue anyway plays the reel; going back shows the feed.
- Clicking Messenger opens `/messages/`, and no chat popup appears.
- Each setting switched off restores Facebook's normal behavior with no reload.

## Risks

- The Friends feed may refresh or reset its filter after some interactions. The router reapplies it only on a navigation to Home, never in the middle of a page.

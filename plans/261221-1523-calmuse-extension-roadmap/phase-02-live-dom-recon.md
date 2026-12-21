---
phase: 2
title: "Phase 2: Live DOM recon"
status: done
priority: P1
effort: "0.5d remaining"
dependencies: [1]
---

# Phase 2: Live DOM recon

## Overview

Confirm every selector, URL and label against the live, logged-in Facebook build,
then turn the findings into the selector registry and sanitized test fixtures.

**The first recon pass was done on 2026-12-21** with agent-browser (headed
Chromium under WSLg, using the local recon profile `~/.cache/calmuse-recon-profile`,
outside the repo). Findings: [docs/selector-recon.md](../../docs/selector-recon.md).

## Confirmed in the first pass

- [x] Host redirects to `web.facebook.com`: match `*.facebook.com`
- [x] Friends feed `/?filter=friends&sk=h_chr`; sibling tabs all/favorites/groups/pages
- [x] Messages `/messages/`, Settings `/settings`
- [x] Logout: account dialog → `[role="menuitem"]` "Log out" (no URL)
- [x] All top-bar controls (aria-labels), the left rail, the composer, Stories, the new message button
- [x] Feed unit anchor `[aria-posinset][data-focus="feed_story"]`; **no `[role="feed"]`**
- [x] Reels and PYMK shelves: `h3` titles; Share/Like/Comment aria-label patterns
- [x] Right-rail ads: `[aria-label$="sponsored content"]`
- [x] In-feed subtitle is an SVG glyph drawing: "Sponsored" cannot be read as text
- [x] Facebook's theme variable names and light values; dark mode class `.__fb-dark-mode`
- [x] Chronological feeds (`sk=h_chr`) showed no shelves or ads in about 30 posts

## Remaining

- [x] Capture one **in-feed ad** on the main feed (`/`), and record its `__tn__` value, its link targets and any other structural difference from a normal post
- [x] Record Facebook's dark mode variable values (the user switches Facebook to dark themselves; recon must not change account settings). Read from the `.__fb-dark-mode` rules in Facebook's stylesheets, without switching the account
- [x] Engagement selectors for reading mode: comment previews, "X shared this" lines
- [x] Save sanitized fixtures and pass the fixture privacy test

## Files to create

- `/home/bim-dev/projects/calmuse/src/content/selectors.ts`: every selector from `docs/selector-recon.md`, grouped by rule key (matching `Settings.hide`).
- `/home/bim-dev/projects/calmuse/src/content/locale/en.ts`: English labels (`Reels`, `People you may know`, `What's on your mind`, `Log out`, aria-label prefixes). Normalize zero-width characters before comparing.
- `/home/bim-dev/projects/calmuse/src/shared/urls.ts`: `FRIENDS_FEED_PATH`, `MESSAGES_PATH`, `SETTINGS_PATH`, blocked path patterns.
- `/home/bim-dev/projects/calmuse/tests/fixtures/*.html`: sanitized snapshots of the top bar, left rail, right rail with an ad, a normal post, an in-feed ad (once captured), the Reels shelf, the PYMK shelf, Stories, the composer and the account menu.
- `/home/bim-dev/projects/calmuse/scripts/sanitize-fixture.ts`: replaces names, text, image `src`, profile/group IDs and `__cft__` tokens with placeholders; drops `<script>` and inline styles.
- `/home/bim-dev/projects/calmuse/scripts/capture-fixture.sh`: runs agent-browser `eval` against the recon session to dump a region's `outerHTML` and pipe it through the sanitizer.
- `/home/bim-dev/projects/calmuse/tests/fixtures-clean.test.ts`: fails if a fixture contains `fbcdn`/`scontent` URLs, numeric IDs of 8+ digits, or `__cft__` tokens.

## Implementation steps

1. Reopen the recon session: `agent-browser --session calmuse-recon --headed --profile ~/.cache/calmuse-recon-profile open https://www.facebook.com/`. Read-only: no posting, reacting, following or setting changes.
2. Scroll the main feed until an in-feed ad appears; capture its structure.
3. Capture and sanitize every fixture, then review each one by hand.
4. Write `selectors.ts`, `locale/en.ts` and `urls.ts` from `docs/selector-recon.md`.
5. Update `docs/selector-recon.md` with the remaining facts and their dates.

## Success criteria

- Every remaining item is checked off in `docs/selector-recon.md`.
- `npm test` passes, including the fixture privacy check.
- No generated Facebook class name (such as `x1n2onr6`) appears in `selectors.ts`.

## Risks

- In-feed ads may be rare for this account. If none appear after 100 posts on the main feed, ship v1 with the chronological feed as the ad defense and add the ad detector in a patch release.

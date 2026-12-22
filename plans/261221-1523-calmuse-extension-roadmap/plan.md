---
title: "Calmuse: distraction-free Facebook Chrome extension"
description: "Build and ship Calmuse, a Manifest V3 Chrome extension that turns facebook.com into a calm, reading-first Friends feed with themes and a reading mode."
status: in-progress
priority: P1
effort: 9d
tags: [feature, frontend, chrome-extension]
blockedBy: []
blocks: []
created: 2026-12-21
---

# Calmuse: distraction-free Facebook

## Overview

Calmuse is a Chrome Web Store extension (Manifest V3, TypeScript + Vite). It hides
Facebook's navigation clutter, suggestions, Reels and ads. It sends Home to
Facebook's built-in Friends feed and adds light/dark/auto themes, a reading mode,
and a settings popup. The project starts from an empty folder.

Source contract: [brainstorm report](../reports/brainstorm-261221-2213-calmuse-facebook-declutter.md).
Live DOM evidence (2026-12-21): [docs/selector-recon.md](../../docs/selector-recon.md).

## Architecture

```mermaid
flowchart LR
  subgraph Extension
    P[Popup<br/>toggles + account links] -- chrome.storage.sync --> S[(Settings)]
    S -- onChanged --> C
    subgraph C[Content script on facebook.com]
      E[early.ts<br/>document_start:<br/>inject CSS + html classes]
      R[router.ts<br/>SPA URL watcher]
      F[feed-filter.ts<br/>MutationObserver]
      M[messenger.ts<br/>click intercept]
    end
    R --> RD[Friends feed redirect]
    R --> I[Blocked-page interstitial]
    E --> CSS[hide.css / theme.css / reading.css]
    F --> SEL[selectors.ts + locale/en.ts]
  end
```

Key design rules (each one comes from the contract):

- **No flash.** Hide rules are on by default in CSS. The content script runs at
  `document_start`, and a setting only *turns a rule off*, through an attribute on
  `<html>`. The last known settings are also cached in the page's `localStorage`,
  so they can be read synchronously before `chrome.storage` answers.
- **Stable hooks only.** Selectors use `role`, `aria-label`, `href` patterns,
  `data-pagelet` and heading text, never Facebook's generated class names. All
  selectors and English labels live in one place (`selectors.ts`, `locale/en.ts`).
- **Themes override Facebook's CSS variables**, not its markup.
- **Permissions:** only `storage` plus host access to `https://*.facebook.com/*`.
  (Recon showed `www.facebook.com` redirects to `web.facebook.com` in some regions.)
  No remote code, no analytics.

## Phases

| # | Phase | Priority | Effort | Depends on | Status |
|---|-------|----------|--------|------------|--------|
| 1 | [Project scaffold](./phase-01-project-scaffold.md) | P1 | 0.5d | — | Done |
| 2 | [Live DOM recon](./phase-02-live-dom-recon.md) | P1 | 1d | 1 | Done |
| 3 | [Static declutter layer](./phase-03-static-declutter-layer.md) | P1 | 1d | 2 | Done |
| 4 | [Feed filters](./phase-04-feed-filters.md) | P1 | 1.5d | 2, 3 | Done |
| 5 | [Navigation control](./phase-05-navigation-control.md) | P1 | 1d | 2, 3 | Done |
| 6 | [Themes](./phase-06-themes.md) | P2 | 1d | 2, 3 | Done (one check needs the user) |
| 7 | [Reading mode](./phase-07-reading-mode.md) | P2 | 0.5d | 3, 6 | Done |
| 8 | [Popup and settings](./phase-08-popup-settings.md) | P1 | 1d | 1, 3–7 | Done |
| 9 | [Testing and QA](./phase-09-testing-qa.md) | P1 | 1d | 3–8 | Done |
| 10 | [Web Store release](./phase-10-web-store-release.md) | P1 | 0.5d + review wait | 9 | In progress: published 2026-12-22; release tag and store-build QA left |

Phases 4, 5 and 6 only depend on 2 and 3. They touch separate files and can be
built in any order.

## Milestones

1. **M1, usable for yourself (phases 1–5):** you can load it unpacked and get a clean Friends feed with no ads, Reels or suggestions.
2. **M2, feature complete (phases 6–8):** themes, reading mode and the popup work.
3. **M3, shipped (phases 9–10):** it passes QA and is published on the Chrome Web Store. [Published 2026-12-22](https://chromewebstore.google.com/detail/calmuse/elmgkffgjkeamalglpchfejffhplilnf).
4. **After launch:** a maintenance loop for selector breakage (see phase 10), then more languages (Vietnamese first).

## Success Criteria

These match the brainstorm contract's acceptance criteria.

- [x] The Home page shows the Friends feed with every listed item hidden, and nothing flashes on first paint.
- [x] Scrolling 50+ posts shows no Sponsored post, Reels box or "People you may know" box. Debug mode logs any miss.
- [x] The Messenger icon opens `facebook.com/messages/` without the chat popup.
- [x] `/reel/…`, `/reels/`, `/marketplace`, `/gaming` and `/watch` show the blocked screen, and "continue anyway" works.
- [x] Every popup switch applies without a reload and is kept across sessions.
- [ ] The popup has working Settings and Log out links. (Both pass unit tests; neither was clicked on the live site. Log out would end the recon session: check it with a test account.)
- [x] Light, dark and auto themes look right on the feed, post dialogs and top bar. (Auto checked in e2e only.)
- [x] Reading mode gives one centered narrow column with larger type and no engagement noise.
- [x] The build outputs a Web Store zip with only the `storage` permission plus `*.facebook.com` host access.
- [x] Right-column Sponsored ads are hidden on every page.

## Risks

| Risk | Impact | Mitigation |
|---|---|---|
| In-feed ad labels are drawn as SVG glyphs or shuffled letters (both confirmed), so text matching cannot find them; ads also appear on the Friends feed | Ads leak through | Structural detector (tracking link without `__tn__`), checked on 17 live ads; selectors in one file; fixtures for both label styles; debug logging; [maintenance runbook](../../docs/maintenance-runbook.md) |
| The Friends feed URL changes or disappears | The redirect breaks | Confirm it in phase 2; the URL is one constant; the redirect turns itself off if the page does not load as a Friends feed |
| No way to log out once the avatar menu is hidden | Users get stuck | Log out in the popup (phase 8) |
| Web Store rejection for trademarks or permissions | Launch is delayed | No Meta logo or "Facebook" in the extension name; minimal permissions; privacy policy |
| Personal data ends up in test fixtures | Privacy leak in the repo | Phase 2 includes a mandatory sanitization step and a check that fails on real names and image URLs |

## Validation Log

### Session 1 (2026-12-21): live recon
- Recon findings: [docs/selector-recon.md](../../docs/selector-recon.md). Verified: hosts, URLs, top bar, regions, feed unit anchor, shelves, right-rail ads, theme variables, logout menu. Failed assumptions corrected: `[role="feed"]` no longer exists; in-feed "Sponsored" cannot be read as text; `www` redirects to `web.facebook.com`.
- **Decision (user):** Home opens the Friends feed by default. Facebook's own feed tabs (All / Favourites / Friends / Groups / Pages) stay visible, so group posts are one tap away, and Calmuse remembers the last tab chosen. This settles the conflict between "Friends feed" and "keep group posts in the feed".
- New requirement found: hide the right-rail Sponsored block (part of the `sponsored` rule).

### Whole-Plan Consistency Sweep
- Searched all phase files for `role="feed"`, `www.facebook.com/*` and "working guess": none left. Phases 1, 3, 4, 5 and 6 now cite the confirmed selectors.

### Session 2 (2026-12-21): implementation and live smoke test
- CRXJS replaced by plain Vite builds (the phase 1 fallback): CRXJS 3 failed on Vite 8 and loads content scripts asynchronously.
- Ads do appear on the Friends feed (often at position 1), with a shuffled-text "Ad" label instead of SVG glyphs. The detector now uses a structural signal that covers both styles: a `__cft__` tracking link without `__tn__`.
- On the chronological feeds post authors are `h3`, the same level as shelf titles. Posts and shelves are now told apart by the "Actions for this post by" label.
- Dark theme gaps found live and fixed: search box, round buttons, selected feed tab, dialog backdrop.
- The interstitial now keeps focus and keyboard input (Facebook moved focus to the reel behind it).
- Live QA results: [docs/qa-checklist.md](../../docs/qa-checklist.md).

## Unresolved questions

- Log out and the Facebook settings link were not clicked live (unit-tested only). Check them with a test account.
- Calmuse's theme versus Facebook's own dark-mode setting: needs the user to switch their account to dark once.
- Store listing: a screenshot of the cleaned-up feed needs a test account with no real people.
- The `v1.0.0` tag and a live QA pass on the installed store build are still open (phase 10).

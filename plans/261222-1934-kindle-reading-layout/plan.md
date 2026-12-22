---
title: "Kindle-like reading layout"
description: "Turn Facebook's feed into one centered, warm, book-like page with a Calmuse menu, Aa reading controls, bundled fonts and a choice of Home feed."
status: in-progress
priority: P1
effort: 3d
branch: feat/kindle-reading-layout
tags: [feature, frontend, chrome-extension]
blockedBy: []
blocks: []
created: 2026-12-22
---

# Kindle-like reading layout

Contract: [brainstorm report](../reports/brainstorm-261222-1934-kindle-reading-ui.md) (outcome, constraints,
non-goals, acceptance criteria). The user approved it and the
[mockup](../reports/mockup-261222-1934-kindle-reading-ui.html) on 2026-12-22, including on by default for current users.

## Phases

| # | Phase | Depends on | Status |
|---|---|---|---|
| 1 | [Settings and Home feed](./phase-01-settings-and-home-feed.md) | none | Done |
| 2 | [Warm palette and fonts](./phase-02-warm-palette-and-fonts.md) | 1 | Done |
| 3 | [Page layout](./phase-03-page-layout.md) | 1, 2 | Done |
| 4 | [Menu and Aa panel](./phase-04-menu-and-aa-panel.md) | 1, 3 | Done |
| 5 | [Popup, docs and live QA](./phase-05-popup-docs-and-live-qa.md) | 1 to 4 | In progress: rest of the live QA, then the store upload (user action) |

## Live facts behind the design (All feed, 1600 px window, 2026-12-22)

- `[role="banner"]` holds separate fixed panels: logo and search (left, 360 px), tabs (full width), account
  controls (right). The search dropdown opens inside the left panel, so search needs no moving.
- The feed tabs (All, Favourites, Friends, Groups, Pages) are `[role="navigation"][aria-label="Feeds"]`, a left column.
- With that column hidden, the feed column centers itself. `[role="main"]` is nested twice; the inner one holds the column.
- The column's inner wrapper has a fixed 680 px width. Overriding it reflows posts and photos correctly.
- Post text carries `data-ad-rendering-role="story_message"` on group posts too.
- Ads do appear on the All feed.

## Decisions made while planning

- **New `readingLayout` key instead of `readingMode`.** Stored settings hold `readingMode: false` for anyone who ever
  changed a switch, so reusing it would leave current users on the old look.
- **The layout applies on Home feeds only.** Other pages get the warm colors and keep today's reduced top bar. Group
  and Messenger pages have their own left columns, which the Calmuse menu would cover.
- **Fonts are extension files in `web_accessible_resources`.** This makes Calmuse detectable by facebook.com, but it
  already is, through its `data-cm-*` attributes and its local storage key. Fonts load only when chosen.
- **The menu and panel live in a shadow root**, so Facebook's styles and ours cannot affect each other.

- **Facebook's logo is removed from the reading page** even when its own switch is off, and a refresh button takes over
  its job (user request, 2026-12-22).
- **Favourites is in the menu.** The page hides Facebook's feed list, so leaving it out would have removed the only way there.

## Risks

| Risk | Mitigation |
|---|---|
| Facebook changes the column structure | Selectors stay in one file; without a match, posts keep Facebook's width and remain usable |
| Hidden tabs leave no way around the site | The menu links to every feed, Saved and Messenger; the popup switch restores the old layout |
| Broad `:has()` rules slow scrolling | Scope them to the inner main; check the scan and scroll cost live |

Rollback: turn the "Reading layout" switch off, or revert the branch. Stored settings stay readable by 1.0.0,
which drops unknown keys.

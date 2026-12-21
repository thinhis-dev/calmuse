---
phase: 7
title: "Phase 7: Reading mode"
status: done
priority: P2
effort: "0.5d"
dependencies: [3, 6]
---

# Phase 7: Reading mode

## Overview

An optional mode (`readingMode`, off by default) that turns the feed into one
calm column: narrow and centered, with larger type and the engagement noise hidden.

## Design (as the user chose: narrow column + hide engagement noise)

- `reading.css`, active under `html[data-cm-reading]`:
  - The feed column is centered with `max-width` around 600 px. The right rail (contacts) is hidden.
  - Post text is larger (about 1.15×) with more line height and generous spacing between posts.
  - Hidden: reaction counts and the reaction icon summary, "X comments" / "X shares" counts, inline comment previews and the comment composer under each post, and "X shared this" / "X likes this" lines.
  - Kept: the Like and Comment action buttons (you can still interact), images and video.
- Clicking "Comment" or opening a post dialog still shows the full comments. Only
  the previews in the feed are hidden.

## Files to create / modify

- Create: `/home/bim-dev/projects/calmuse/src/content/styles/reading.css`
- Modify: `/home/bim-dev/projects/calmuse/src/content/selectors.ts`: add selectors for engagement elements (confirm them live; add to `docs/selector-recon.md`).
- Modify: `/home/bim-dev/projects/calmuse/src/content/apply-settings.ts`: the `data-cm-reading` attribute.
- Modify: `/home/bim-dev/projects/calmuse/tests/hide-css.test.ts`: reading mode checks against the post fixture.

## Todo

- [x] Confirm the selectors for engagement elements
- [x] Narrow centered column with larger type
- [x] Hide counts, comment previews and social-context lines
- [x] Check it in both themes

## Success criteria

- With reading mode on, the feed is one centered column, no reaction or comment counts show, and no comment previews show under posts.
- Opening a post dialog still shows its comments.
- Turning it off restores the normal cleaned-up feed with no reload.

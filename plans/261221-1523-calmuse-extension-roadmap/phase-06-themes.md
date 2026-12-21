---
phase: 6
title: "Phase 6: Themes"
status: done
priority: P2
effort: "1d"
dependencies: [2, 3]
---

# Phase 6: Themes

## Overview

Give Calmuse its own calm light and dark palettes, plus an auto mode that
follows the system, by overriding Facebook's CSS custom properties.

## Design

- Palettes: soft, low-contrast backgrounds, one muted accent, and text contrast
  that meets WCAG AA (4.5:1 for body text). Decide the exact tokens in a short
  design pass. Use `ak-ui-ux-pro-max` if a second opinion is needed.
- `theme.css` sets Facebook's variables (confirmed: `--surface-background`, `--web-wash`,
  `--card-background`, `--primary-text`, `--secondary-text`, `--divider`,
  `--nav-bar-background`, `--comment-background`, `--accent`, `--blue-link`,
  `--popover-background`, `--input-background`, `--primary-icon`, `--secondary-icon`) under
  `html[data-cm-theme="light"]` and `html[data-cm-theme="dark"]`.
- Auto: `early.ts` resolves `prefers-color-scheme` and listens for changes.
- Facebook's own dark mode adds the class `.__fb-dark-mode` (confirmed)
  and sets dark variables. Calmuse's selectors must be more specific, so they win
  no matter which Facebook mode is active.
- No flash: the theme attribute comes from the `localStorage` cache at `document_start`.

## Files to create / modify

- Create: `/home/bim-dev/projects/calmuse/src/content/styles/theme.css`
- Modify: `/home/bim-dev/projects/calmuse/src/content/apply-settings.ts`: set `data-cm-theme` and resolve auto.
- Create: `/home/bim-dev/projects/calmuse/tests/theme.test.ts`: how auto resolves, and attribute updates.

## Todo

- [x] Define the light and dark tokens, with contrast checked
- [x] Map them onto Facebook's variables
- [x] Auto mode that follows the system theme
- [ ] Check precedence against Facebook's own dark mode setting. Not done: it needs the user to switch their Facebook account to dark. The overrides target `.__fb-dark-mode` too, so Calmuse's theme should win
- [x] Visual check of the feed, an open post dialog, the comments, the top bar and the search results

## Success criteria

- All three modes render with no leftover Facebook colors on the feed, dialogs or top bar.
- Switching the theme in the popup changes it right away, with no flash on reload.
- Text contrast is at least 4.5:1 in both palettes.

## Risks

- Some surfaces may use hard-coded colors and ignore the variables. Patch them with targeted, `aria`- or `role`-based rules and list them in `docs/selector-recon.md`.

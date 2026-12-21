---
phase: 3
title: "Phase 3: Static declutter layer"
status: done
priority: P1
effort: "1d"
dependencies: [2]
---

# Phase 3: Static declutter layer

## Overview

Hide the fixed page chrome with CSS injected at `document_start`, so nothing
flashes on screen, and simplify the search bar. Each rule can be switched off
from settings without a reload.

## Covered rules

Left rail, nav tabs (Reels, Marketplace, Groups, Gaming), app menu,
notifications, account menu/avatar, logo, composer, Stories, the new message
button, the Share button on posts, and the **right-rail Sponsored block**
(part of the `sponsored` rule).

Selectors come from `docs/selector-recon.md` (confirmed 2026-12-21). Examples:
`[role="navigation"][aria-label="Shortcuts"]` (left rail),
`[role="button"][aria-label="Facebook menu"]`, `[aria-label="Account, your profile"]`,
`[role="region"][aria-label="Stories"]`, `[aria-label="New message"]`,
`[aria-label^="Share "][aria-label*="post"]`. For the right-rail ad, hide the
ad cards (`:has([aria-label$="sponsored content"])`) and the `h3` heading above them.
The composer has no aria-label of its own, so hide the card that `:has()` the
`[aria-label="Photo/video"]` + `[aria-label="Live video"]` buttons.

## Design

- `hide.css`: one block per rule, guarded by an opt-out attribute:
  `html:not([data-cm-show-left-rail]) <selector> { display: none !important; }`.
  The rule is on by default, so it applies before settings have loaded.
- `early.ts`: at `document_start`, add the stylesheet to `document.documentElement`.
  Read the settings cache from `localStorage`, set the `data-cm-show-*` attributes,
  then load `chrome.storage`, fix any differences and refresh the cache.
- Where `:has()` is needed (to hide a parent by its child), use it. Chrome
  supports it, so no JavaScript is needed for static elements.
- Search bar: hide the logo, widen and soften the input. Facebook's search
  behavior stays as it is.
- Hiding the "Home" tab's siblings leaves Home and Messenger as the only top-bar
  controls besides search.

## Files to create / modify

- Create: `/home/bim-dev/projects/calmuse/src/content/styles/hide.css`
- Create: `/home/bim-dev/projects/calmuse/src/content/apply-settings.ts`: maps `Settings` to `<html>` attributes, plus the `localStorage` cache.
- Modify: `/home/bim-dev/projects/calmuse/src/content/early.ts`: inject the CSS and subscribe to `onSettingsChanged`.
- Create: `/home/bim-dev/projects/calmuse/tests/apply-settings.test.ts`
- Create: `/home/bim-dev/projects/calmuse/tests/hide-css.test.ts`: loads the fixtures in jsdom with the stylesheet and checks that `getComputedStyle(...).display === 'none'` for each rule. jsdom supports only basic selector matching; any rule using `:has()` is checked in phase 9 with Playwright.

## Implementation steps

1. Generate the `hide.css` blocks from `selectors.ts`, so selectors are written in one place only (a small build-time step, or a `?inline` CSS string built in TypeScript).
2. Write `apply-settings.ts`. Attribute names come from the `Settings.hide` keys in kebab-case.
3. Wire up `early.ts`.
4. Check it by hand on live Facebook: hard refresh, nothing flashes, and toggling a setting through the DevTools storage panel applies right away.

## Todo

- [x] Generate the CSS from the selector registry
- [x] Map settings to attributes, with the localStorage cache
- [x] Simplify the search bar
- [x] Unit tests for the attribute mapping
- [x] Manual check: nothing flashes on hard refresh

## Success criteria

- On the Home page, only the simple search bar, Home and Messenger are left in the top bar. The left rail, composer, Stories and the new message button are gone.
- The Share button is missing on every post, including posts loaded later by scrolling (CSS covers them automatically).
- The right column shows no Sponsored block.
- Turning any rule off in storage brings the element back with no reload.

## Risks

- Hide rules must not catch the feed tabs (`a[href*="sk=h_chr"]`). Those tabs stay visible by design (see the Validation Log in plan.md).
- Hiding the left rail can leave an empty column. Add a layout rule that reclaims the space (center the feed column).

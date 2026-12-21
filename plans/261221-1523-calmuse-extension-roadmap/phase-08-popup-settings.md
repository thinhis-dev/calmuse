---
phase: 8
title: "Phase 8: Popup and settings"
status: done
priority: P1
effort: "1d"
dependencies: [1, 3, 4, 5, 6, 7]
---

# Phase 8: Popup and settings

## Overview

A small, calm popup with switches for every setting, plus Settings and Log out
links that replace the hidden account menu.

## Layout (top to bottom)

1. **Theme:** segmented control, Auto / Light / Dark.
2. **Reading mode:** switch.
3. **Feed:** switches for Friends feed, block Reels/Marketplace/Gaming/Watch, and open Messenger as a full page.
4. **Hide** (collapsible, all on by default): one switch per `Settings.hide` key, with plain labels such as "Left sidebar", "Sponsored posts" and "People you may know".
5. **Account:** "Facebook settings" opens `SETTINGS_URL` in the active tab. "Log out" works as described below.
6. Footer: version, "Debug mode" switch, and a link to the privacy policy.

## Log out design

Facebook logs out with a POST that carries a security token, so there is no plain
URL to link to. The flow:

1. The popup sends `{type: 'logout'}` to the content script in the active Facebook tab (`chrome.tabs.sendMessage`).
2. The content script briefly shows the account menu (it removes its own `data-cm-show-account-menu` override), opens the menu with a scripted click, and clicks the "Log out" item (selector confirmed in phase 2).
3. If no Facebook tab is active, the popup opens facebook.com in a new tab first, then sends the message once that tab has loaded.
4. If the menu item cannot be found, show the account menu permanently for this page and tell the user to log out by hand.

This needs no extra permission: the `tabs` permission is not required for
`chrome.tabs.sendMessage` and `chrome.tabs.create`.

## Files to create / modify

- Modify: `/home/bim-dev/projects/calmuse/src/popup/index.html`, `popup.ts`
- Create: `/home/bim-dev/projects/calmuse/src/popup/popup.css`: uses the same palette as phase 6, and follows the system theme.
- Create: `/home/bim-dev/projects/calmuse/src/content/account-actions.ts`: the logout handler.
- Create: `/home/bim-dev/projects/calmuse/tests/popup.test.ts`: switches read and write settings.

## Todo

- [x] Popup layout and styles
- [x] Two-way binding to `chrome.storage.sync`
- [x] Facebook settings link
- [x] Logout through the content script, with fallbacks (unit-tested against the live account-menu fixture; not clicked live, since it would log out the recon session)
- [x] Keyboard and screen-reader pass (labels, focus order)

## Success criteria

- Each switch takes effect in open Facebook tabs right away and is kept after Chrome restarts.
- "Facebook settings" opens the settings page.
- "Log out" logs the user out from a Facebook tab and from a non-Facebook tab.
- The popup can be used with the keyboard alone.

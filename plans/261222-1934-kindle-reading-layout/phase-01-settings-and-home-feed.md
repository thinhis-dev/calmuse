---
phase: 1
title: "Settings and Home feed"
status: completed
priority: P1
effort: "3h"
dependencies: []
---

# Phase 1: Settings and Home feed

## Goal
Store the new choices, and open Home on All by default.

## Files
- Modify: `src/shared/settings.ts`, `src/content/friends-feed.ts`, `src/content/early.ts`, `src/content/apply-settings.ts`
- Test: `tests/settings.test.ts`, `tests/friends-feed.test.ts`, `tests/apply-settings.test.ts`

## Steps
1. Replace `readingMode` with `readingLayout` (default on).
2. Add `reading`: font, custom font name, size (16 to 30), line height (1.3 to 2.1), line width (24 to 44). Clamp numbers and clean the custom name.
3. Replace `friendsFeed` with `homeFeed`: `all` (default), `friends`, `favorites`, `groups`, `pages`, `last`, `facebook`.
   A stored `friendsFeed: false` becomes `facebook`. `feedFilter` stays as the last tab used.
4. Write the reading values as CSS variables on `<html>`.

## Verification
- `npm test`, `npm run typecheck`
- Tests cover old stored settings, bad values, and each `homeFeed` choice.

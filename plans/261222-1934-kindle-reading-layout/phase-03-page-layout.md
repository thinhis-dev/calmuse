---
phase: 3
title: "Page layout"
status: completed
priority: P1
effort: "1d"
dependencies: [1, 2]
---

# Phase 3: Page layout

## Goal
Make the feed one centered page with no Facebook chrome or cards.

## Files
- Modify: `src/content/selectors.ts`, `src/content/hide-css.ts`, `src/content/early.ts`, `src/content/styles/reading.css`, `src/content/styles/layout.css`
- Test: `tests/hide-css.test.ts`, `e2e/content.spec.ts`, `e2e/fake-facebook.ts`

## Steps
1. Set the layout attribute only on Home feeds, and update it on route changes.
2. Hide the tab bar, account controls and Feeds column. Keep search, restyled.
3. Page column 48% of the window (minimum 560 px); posts inside follow the line width setting.
4. Remove card backgrounds, borders and shadows; add thin dividers; apply the font settings to post text and authors.
5. Shrink Like and Comment to small grey controls with no counts.
6. Apply the font settings to an opened post dialog too.

## Verification
- `npm test`, `npx playwright test`
- Live: measure the column and check posts with text, photos, video, links, shared posts and colored backgrounds.

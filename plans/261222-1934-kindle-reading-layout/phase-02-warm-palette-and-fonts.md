---
phase: 2
title: "Warm palette and fonts"
status: completed
priority: P1
effort: "3h"
dependencies: [1]
---

# Phase 2: Warm palette and fonts

## Goal
Give both themes Kindle-like warm colors, and ship five book fonts with Vietnamese support.

## Files
- Modify: `src/content/styles/theme.css`, `src/content/styles/interstitial.css`, `src/popup/popup.css`, `src/manifest.ts`, `scripts/content-css.ts`
- Create: `src/content/styles/fonts.css`, `public/fonts/*.woff2`, `public/fonts/licenses/*`
- Test: `tests/theme.test.ts`, `tests/manifest.test.ts`, `e2e/content.spec.ts`

## Steps
1. Replace the palettes in the page, interstitial and popup.
2. Add Literata, Source Serif 4, Lora, Merriweather and Be Vietnam Pro (latin, latin-ext, vietnamese) with their license files.
3. List the fonts in `web_accessible_resources` for `*.facebook.com` only.

## Verification
- Contrast tests pass at 4.5:1.
- An e2e test serves Facebook's font policy and sees the chosen font load.
